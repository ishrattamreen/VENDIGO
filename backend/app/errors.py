"""Domain errors raised by services and routes.

Each error carries the HTTP status it maps to, so route code never needs try/except
boilerplate: `app.error_handlers` turns any AppError into a JSON `{"detail": ...}` response.
This module has no third-party imports on purpose, so services stay easy to unit test.
"""


class AppError(Exception):
    status_code = 500
    default_detail = "Internal server error"

    def __init__(self, detail: str | None = None, *, headers: dict[str, str] | None = None):
        self.detail = detail or self.default_detail
        self.headers = headers
        super().__init__(self.detail)


class BadRequestError(AppError):
    status_code = 400
    default_detail = "Bad request"


class UnauthorizedError(AppError):
    status_code = 401
    default_detail = "Authentication required"

    def __init__(self, detail: str | None = None):
        super().__init__(detail, headers={"WWW-Authenticate": "Bearer"})


class ForbiddenError(AppError):
    status_code = 403
    default_detail = "You do not have permission to do that"


class NotFoundError(AppError):
    status_code = 404
    default_detail = "Not found"


class ConflictError(AppError):
    status_code = 409
    default_detail = "Conflict"


class InternalError(AppError):
    status_code = 500


class UpstreamError(AppError):
    """A service we depend on (e.g. Supabase auth) failed or is unreachable."""

    status_code = 502
    default_detail = "A required service is unavailable. Please try again."
