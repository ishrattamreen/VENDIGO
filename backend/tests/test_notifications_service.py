from datetime import UTC, datetime

from app.notifications.service import clear_notifications, list_notifications, notify
from tests.fakes import FakeSupabase


class BrokenNotifications(FakeSupabase):
    def table(self, name):
        if name == "notifications":
            raise RuntimeError("database down")
        return super().table(name)


def test_notify_adds_a_row_for_the_vendor():
    db = FakeSupabase()
    notify(db, "v1", "Hello")
    assert db.tables["notifications"][0]["vendor_id"] == "v1"
    assert db.tables["notifications"][0]["message"] == "Hello"


def test_notify_can_set_the_timestamp():
    db = FakeSupabase()
    when = datetime(2026, 1, 2, 3, 4, 5, tzinfo=UTC)
    notify(db, "v1", "Hello", created_at=when)
    assert db.tables["notifications"][0]["created_at"] == when.isoformat()


def test_notify_never_raises():
    notify(BrokenNotifications(), "v1", "Hello")  # must not raise


def test_list_returns_only_this_vendors_notifications_newest_first():
    db = FakeSupabase(
        notifications=[
            {"id": "n1", "vendor_id": "v1", "message": "old", "created_at": "2026-01-01"},
            {"id": "n2", "vendor_id": "v1", "message": "new", "created_at": "2026-02-01"},
            {"id": "n3", "vendor_id": "v2", "message": "other", "created_at": "2026-03-01"},
        ]
    )
    assert [n["message"] for n in list_notifications(db, "v1")] == ["new", "old"]


def test_clear_removes_only_this_vendors_notifications():
    db = FakeSupabase(
        notifications=[
            {"id": "n1", "vendor_id": "v1", "message": "a", "created_at": "2026-01-01"},
            {"id": "n2", "vendor_id": "v2", "message": "b", "created_at": "2026-01-02"},
        ]
    )
    assert clear_notifications(db, "v1") == {"message": "Notifications cleared"}
    assert [n["id"] for n in db.tables["notifications"]] == ["n2"]


def test_clearing_an_empty_inbox_is_fine():
    assert clear_notifications(FakeSupabase(), "v1") == {"message": "Notifications cleared"}
