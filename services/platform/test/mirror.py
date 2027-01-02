from tempfile import TemporaryDirectory
from pathlib import Path
import sqlite3
import duckdb
from sdk.sync.mirror import mirror

with TemporaryDirectory() as folder:
    root=Path(folder)
    db=root/"workspaces/shop/test"
    db.mkdir(parents=True)
    (root/"policy").mkdir()
    policy=root/"policy/enabled"
    policy.write_text("sqlite\nduckdb\n")
    target=root/"shop.duckdb"
    conn=sqlite3.connect(db/"app.sqlite")
    conn.executescript("""
    CREATE TABLE published(name,definition);
    INSERT INTO published VALUES('items','{"columns":[{"name":"id","primaryKey":true},{"name":"title"}]}');
    CREATE TABLE data_items(id INTEGER PRIMARY KEY,title);
    CREATE TABLE events(seq INTEGER PRIMARY KEY,resource,record_id);
    INSERT INTO data_items VALUES(1,'A'),(2,'B');
    INSERT INTO events VALUES(1,'items',1),(2,'items',2);
    """)
    def run(**kwargs):
        return mirror(root,"shop","test","items",target,{"title":"label"},**kwargs)
    config=root/"integrations.json"
    config.write_text('{"scheduler":{"minFreeMB":9999999999999}}')
    assert run()["deferred"]=="memory" and not target.exists()
    config.write_text('{"scheduler":{"minFreeMB":0,"maxLoad":100000}}')
    assert run(limit=1)["cursor"]==1
    assert run()["applied"]==1
    with duckdb.connect(str(target)) as dest:
        assert dest.execute("SELECT label FROM replica ORDER BY _source_id").fetchall()==[("A",),("B",)]
        dest.execute("UPDATE replica SET label='local' WHERE _source_id=1")
    conn.executescript("UPDATE data_items SET title='new' WHERE id=1; DELETE FROM data_items WHERE id=2; INSERT INTO events VALUES(3,'items',1),(4,'items',2);")
    assert run()["conflict"]==1
    assert run(resolution="source")["applied"]==2
    assert run()["applied"]==0
    with duckdb.connect(str(target)) as dest:
        assert dest.execute("SELECT label FROM replica").fetchall()==[("new",)]
    policy.write_text("sqlite")
    try:
        run()
        raise AssertionError("Disabled driver")
    except PermissionError:
        pass
    conn.close()
