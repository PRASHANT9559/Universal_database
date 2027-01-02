"""Incremental SQLite to DuckDB mirror for a single published table per destination."""
import argparse
import json
import os
import math
from pathlib import Path
import re
import sqlite3
import duckdb


def identifier(name):
    if not isinstance(name, str) or not re.fullmatch("[a-zA-Z_][a-zA-Z_0-9]{0,62}", name):
        raise ValueError("Invalid name")
    return '"' + name + '"'


def deferred(limits):
    minimum = limits.get("minFreeMB", 128)
    maximum = limits.get("maxLoad", os.cpu_count() or 1)
    if not all(isinstance(n, (int, float)) and math.isfinite(n) and n >= 0 for n in (minimum, maximum)):
        raise ValueError("Invalid scheduler limits")
    available = os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")
    if available < minimum * 1048576:
        return "memory"
    if os.getloadavg()[0] > maximum:
        return "load"


def mirror(root, project, environment, table, destination, mapping, limit=500, resolution="stop"):
    root = Path(root).resolve()
    identifier(table)
    if not re.fullmatch("[a-z][a-z0-9-]{0,39}", project) or environment not in ("development","test","production"):
        raise ValueError("Invalid scope")
    if not mapping or limit < 1 or limit > 5000 or resolution not in ("stop","source"):
        raise ValueError("Invalid options")
    names = [identifier(v) for v in mapping.values()]
    if len(set(v.lower() for v in names)) != len(names):
        raise ValueError("Duplicate destination fields")
    def allowed():
        if not {"sqlite","duckdb"}.issubset((root / "policy/enabled").read_text().splitlines()):
            raise PermissionError("Enable SQLite and DuckDB first")
    allowed()
    config = root / "integrations.json"
    limits = json.loads(config.read_text()).get("scheduler", {}) if config.exists() else {}
    reason = deferred(limits)
    if reason:
        return dict(applied=0, deferred=reason)
    path = root / "workspaces" / project / environment / "app.sqlite"
    source = sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)
    try:
        source.execute("BEGIN")
        schema = json.loads(source.execute("SELECT definition FROM published WHERE name=?", (table,)).fetchone()[0])
        cols = {c["name"]:c for c in schema["columns"]}
        if not set(mapping).issubset(cols):
            raise ValueError("Unknown column")
        pk = identifier(next(c["name"] for c in cols.values() if c.get("primaryKey")))
        query = "SELECT "+",".join(map(identifier,mapping))+" FROM "+identifier("data_"+table)+" WHERE "+pk+"=?"
        signature = json.dumps([str(path),table,list(mapping.items())])
        with duckdb.connect(str(destination),config={"enable_external_access":"false"}) as dest:
            dest.execute("CREATE TABLE IF NOT EXISTS checkpoint(signature VARCHAR PRIMARY KEY, seq BIGINT)")
            dest.execute("CREATE TABLE IF NOT EXISTS baseline(id BIGINT PRIMARY KEY, snapshot VARCHAR)")
            dest.execute("CREATE TABLE IF NOT EXISTS replica(_source_id BIGINT PRIMARY KEY,"+",".join(n+" VARCHAR" for n in names)+")")
            dest.execute("INSERT INTO checkpoint SELECT ?,0 WHERE NOT EXISTS (SELECT 1 FROM checkpoint)",[signature])
            saved, cursor = dest.execute("SELECT * FROM checkpoint").fetchone()
            if saved != signature:
                raise ValueError("Use a new mirror for a different source or mapping")
            events = source.execute("SELECT seq,record_id FROM events WHERE resource=? AND seq>? ORDER BY seq LIMIT ?",(table,cursor,limit))
            count = 0
            for seq, key in events:
                allowed()
                reason = deferred(limits)
                if reason:
                    return dict(applied=count, cursor=cursor, deferred=reason)
                row = source.execute(query,(key,)).fetchone()
                values = [str(v) if v is not None else None for v in row] if row else None
                current = dest.execute("SELECT "+",".join(names)+" FROM replica WHERE _source_id=?",[key]).fetchone()
                last = dest.execute("SELECT snapshot FROM baseline WHERE id=?",[key]).fetchone()
                if resolution=="stop" and json.dumps(current)!=(last[0] if last else "null") and json.dumps(current)!=json.dumps(values):
                    return dict(applied=count,cursor=cursor,conflict=key)
                dest.execute("BEGIN")
                if values is None:
                    dest.execute("DELETE FROM replica WHERE _source_id=?",[key])
                else:
                    dest.execute("INSERT OR REPLACE INTO replica VALUES ("+",".join("?" for _ in range(len(values)+1))+")",[key,*values])
                dest.execute("INSERT OR REPLACE INTO baseline VALUES (?,?)",[key,json.dumps(values)])
                dest.execute("UPDATE checkpoint SET seq=?",[seq])
                dest.execute("COMMIT")
                cursor = seq
                count += 1
            return dict(applied=count,cursor=cursor)
    finally:
        source.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ("root","project","environment","table","destination"):
        parser.add_argument(name)
    parser.add_argument("mapping",type=json.loads)
    parser.add_argument("--limit",type=int,default=500)
    parser.add_argument("--resolution",choices=["stop","source"],default="stop")
    print(json.dumps(mirror(**vars(parser.parse_args()))))
