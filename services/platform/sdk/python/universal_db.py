"""Synchronous Python client. One instance per account and project."""
import http.client
import json
import re
from urllib.parse import urlsplit, urlencode


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


class UniversalClient:
    def __init__(self, base):
        self._base = urlsplit(base)
        url = self._base
        if (url.username is not None or url.password is not None or url.query or url.fragment
            or not url.hostname or not re.fullmatch(r"/v1/[a-z][a-z0-9-]{0,39}/(development|test|production)", url.path)
            or not (url.scheme == "https" or (url.scheme == "http" and url.hostname in ("localhost", "127.0.0.1", "::1")))):
            raise ValueError("Use a project HTTPS base or loopback")
        self._session = None

    def _call(self, path, method="GET", body=None):
        url = self._base
        headers = {}
        if self._session:
            headers["Authorization"] = "Bearer " + self._session["access"]
        if body is not None:
            headers["Content-Type"] = "application/json"
        transport = http.client.HTTPSConnection if url.scheme == "https" else http.client.HTTPConnection
        conn = transport(url.hostname, url.port, timeout=15)
        try:
            conn.request(method, url.path + path, None if body is None else json.dumps(body), headers)
            response = conn.getresponse()
            if not 200 <= response.status < 300:
                raise ApiError(response.status, "Platform request failed")
            return json.loads(response.read())
        finally:
            conn.close()

    def login(self, email, password):
        self._session = None
        self._session = self._call("/login", "POST", dict(email=email, password=password))

    def refresh(self):
        if not self._session:
            raise ApiError(401, "Sign in first")
        self._session = self._call("/refresh", "POST", dict(refresh=self._session["refresh"]))

    def logout(self):
        try:
            self._call("/logout", "POST")
        finally:
            self._session = None

    @staticmethod
    def _path(table, row=None):
        if not re.fullmatch("[A-Za-z_][A-Za-z0-9_]*", table) or (row is not None and type(row) is not int):
            raise ValueError("Invalid table or row")
        return "/data/" + table + ("" if row is None else "/" + str(row))

    def list(self, table, after=0, limit=50):
        return self._call(self._path(table) + "?" + urlencode(dict(after=after, limit=limit)))

    def get(self, table, row):
        return self._call(self._path(table, row))

    def insert(self, table, data):
        return self._call(self._path(table), "POST", data)

    def update(self, table, row, data):
        return self._call(self._path(table, row), "PATCH", data)

    def delete(self, table, row):
        return self._call(self._path(table, row), "DELETE")
