from contextlib import contextmanager
from types import SimpleNamespace

import pytest

from app.auth import service
from app.errors import UnauthorizedError, UpstreamError


class AuthApiError(Exception):
    """Looks like the Supabase auth error: carries an HTTP status."""

    def __init__(self, status):
        super().__init__(f"auth error {status}")
        self.status = status


class FakeAuth:
    def __init__(self, refresh_result=None, refresh_error=None, sign_out_error=None):
        self.calls = []
        self._refresh_result, self._refresh_error, self._sign_out_error = refresh_result, refresh_error, sign_out_error

    def refresh_session(self, refresh_token):
        self.calls.append(("refresh_session", refresh_token))
        if self._refresh_error:
            raise self._refresh_error
        return self._refresh_result

    def sign_out(self, options):
        self.calls.append(("sign_out", options))
        if self._sign_out_error:
            raise self._sign_out_error


@contextmanager
def using_auth(auth):
    original = service.get_auth_client
    service.get_auth_client = lambda: SimpleNamespace(auth=auth)
    try:
        yield auth
    finally:
        service.get_auth_client = original


SESSION = SimpleNamespace(access_token="a", refresh_token="r", user=SimpleNamespace(id="u1", phone="+91"))


def test_refresh_session_returns_the_new_session():
    with using_auth(FakeAuth(refresh_result=SimpleNamespace(session=SESSION))) as auth:
        assert service.refresh_session("old-refresh") is SESSION
    assert auth.calls == [("refresh_session", "old-refresh")]


def test_refresh_session_rejects_tokens_supabase_says_are_invalid():
    for status in (400, 401, 403):
        with using_auth(FakeAuth(refresh_error=AuthApiError(status))):
            with pytest.raises(UnauthorizedError):
                service.refresh_session("bad")


def test_refresh_session_reports_an_outage_as_upstream_error():
    for error in (AuthApiError(500), RuntimeError("network down")):
        with using_auth(FakeAuth(refresh_error=error)):
            with pytest.raises(UpstreamError):
                service.refresh_session("any")


def test_refresh_session_without_a_session_is_unauthorized():
    with using_auth(FakeAuth(refresh_result=SimpleNamespace(session=None))):
        with pytest.raises(UnauthorizedError):
            service.refresh_session("any")


def test_logout_restores_the_session_then_revokes_it():
    with using_auth(FakeAuth(refresh_result=SimpleNamespace(session=SESSION))) as auth:
        service.logout("my-refresh")
    assert auth.calls == [("refresh_session", "my-refresh"), ("sign_out", {"scope": "local"})]


def test_logout_with_an_already_invalid_token_succeeds_without_signing_out():
    with using_auth(FakeAuth(refresh_error=AuthApiError(401))) as auth:
        service.logout("expired-refresh")
    assert auth.calls == [("refresh_session", "expired-refresh")]


def test_logout_reports_an_outage():
    with using_auth(FakeAuth(refresh_error=RuntimeError("down"))):
        with pytest.raises(UpstreamError):
            service.logout("any")


def test_logout_reports_a_failed_sign_out():
    auth = FakeAuth(refresh_result=SimpleNamespace(session=SESSION), sign_out_error=RuntimeError("boom"))
    with using_auth(auth):
        with pytest.raises(UpstreamError):
            service.logout("any")
