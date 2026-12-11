"""A small in-memory stand-in for the Supabase client, used to test the service layer.

It mimics the real query builder closely enough to catch mistakes: select() supports
eq/ilike/order/limit and embedded relations like "*, products(name)"; insert(), update() and
delete() return rows by default and, like the real client, do NOT offer a chained .select().
"""

import re

# table -> {embedded relation name: foreign-key column on that table}
RELATIONS = {
    "inventory": {"products": "product_id"},
    "vendors": {"localities": "locality_id"},
}


class _Result:
    def __init__(self, data):
        self.data = data


class _Filtered:
    def __init__(self, rows):
        self._rows = rows
        self._predicates = []

    def eq(self, column, value):
        self._predicates.append(lambda row: row.get(column) == value)
        return self

    def ilike(self, column, pattern):
        # Our code only sends escaped literals (no wildcards), so this is a case-insensitive equality.
        wanted = re.sub(r"\\(.)", r"\1", pattern).lower()
        self._predicates.append(lambda row: str(row.get(column) or "").lower() == wanted)
        return self

    def _matching(self):
        return [row for row in self._rows if all(check(row) for check in self._predicates)]


class _Select(_Filtered):
    def __init__(self, db, table, columns):
        super().__init__(db.tables.setdefault(table, []))
        self._db, self._table, self._columns = db, table, columns
        self._order = None
        self._limit = None

    def order(self, column, desc=False):
        self._order = (column, desc)
        return self

    def limit(self, count):
        self._limit = count
        return self

    def _embed(self, row):
        for relation, columns in re.findall(r"(\w+)\(([^)]*)\)", self._columns):
            foreign_key = RELATIONS[self._table][relation]
            related = next((r for r in self._db.tables.get(relation, []) if r["id"] == row.get(foreign_key)), None)
            wanted = [c.strip() for c in columns.split(",")]
            row[relation] = {c: related.get(c) for c in wanted} if related else None
        return row

    def execute(self):
        rows = [dict(r) for r in self._matching()]
        if self._order:
            column, desc = self._order
            rows.sort(key=lambda r: r.get(column) or "", reverse=desc)
        if self._limit is not None:
            rows = rows[: self._limit]
        return _Result([self._embed(r) for r in rows])


class _Insert:
    def __init__(self, rows, table_name, payload):
        self._rows, self._table_name, self._payload = rows, table_name, payload

    def execute(self):
        row = {"id": f"{self._table_name}-{len(self._rows) + 1}", **self._payload}
        self._rows.append(row)
        return _Result([dict(row)])


class _Update(_Filtered):
    def __init__(self, rows, changes):
        super().__init__(rows)
        self._changes = changes

    def execute(self):
        matched = self._matching()
        for row in matched:
            row.update(self._changes)
        return _Result([dict(r) for r in matched])


class _Delete(_Filtered):
    def execute(self):
        matched = self._matching()
        for row in matched:
            self._rows.remove(row)
        return _Result([dict(r) for r in matched])


class _Table:
    def __init__(self, db, name):
        self._db, self._name = db, name
        self._rows = db.tables.setdefault(name, [])

    def select(self, columns="*"):
        return _Select(self._db, self._name, columns)

    def insert(self, payload):
        return _Insert(self._rows, self._name, payload)

    def update(self, changes):
        return _Update(self._rows, changes)

    def delete(self):
        return _Delete(self._rows)


class _Rpc:
    def __init__(self, data):
        self._data = data

    def execute(self):
        return _Result(self._data)


class FakeSupabase:
    def __init__(self, **tables):
        self.tables = {name: [dict(r) for r in rows] for name, rows in tables.items()}
        self.rpc_calls = []  # (function name, params)
        self.rpc_results = {}  # function name -> data the call returns

    def rpc(self, name, params):
        self.rpc_calls.append((name, params))
        return _Rpc(self.rpc_results.get(name))

    def table(self, name):
        return _Table(self, name)
