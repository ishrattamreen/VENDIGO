"""Shared lookup tables: localities and products.

Users type names ("Madhapur", "Fresh carrots"), so these helpers find the existing row
case-insensitively or create it, which keeps the tables free of near-duplicates.
"""

from supabase import Client


def clean_name(name: str) -> str:
    """Trim and collapse inner whitespace."""
    return " ".join(name.split())


def _escape_like(value: str) -> str:
    # ilike treats % and _ as wildcards; we want an exact (case-insensitive) match.
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _find_by_name(client: Client, table: str, name: str) -> dict | None:
    response = client.table(table).select("*").ilike("name", _escape_like(name)).limit(1).execute()
    return response.data[0] if response.data else None


def get_or_create_locality(client: Client, name: str) -> str:
    """The id of the locality with this name, creating it if needed."""
    name = clean_name(name)
    found = _find_by_name(client, "localities", name)
    if found:
        return found["id"]
    return client.table("localities").insert({"name": name}).execute().data[0]["id"]


def get_or_create_product(client: Client, name: str, category: str | None) -> dict:
    """The product with this name (the first category recorded wins), creating it if needed."""
    name = clean_name(name)
    found = _find_by_name(client, "products", name)
    if found:
        return found
    return client.table("products").insert({"name": name, "category": category}).execute().data[0]
