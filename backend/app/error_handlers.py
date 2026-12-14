import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError

from app.errors import (
    AppError,
    BadRequestError,
    ConflictError,
    ForbiddenError,
    UnauthorizedError,
)

logger = logging.getLogger(__name__)

# Postgres / PostgREST error codes -> friendly API errors.
_DATABASE_ERRORS: dict[str, AppError] = {
    "23505": ConflictError("That record already exists"),
    "23503": BadRequestError("A referenced record does not exist"),
    "23502": BadRequestError("A required value is missing"),
    "23514": BadRequestError("A value breaks a database rule"),
    "22P02": BadRequestError("A value has an invalid format"),
    "42501": ForbiddenError("You do not have permission to do that"),
    # raised on purpose by our database functions (e.g. create_stop_request) when a rule is broken
    "P0001": BadRequestError("The request could not be completed"),
    "PGRST301": UnauthorizedError("Invalid or expired authentication token"),
    "PGRST302": UnauthorizedError("Authentication token is missing"),
    "PGRST303": UnauthorizedError("Invalid or expired authentication token"),
}


def _json(status_code: int, detail: str, headers: dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"detail": detail}, headers=headers)


async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
    return _json(exc.status_code, exc.detail, exc.headers)


async def handle_database_error(_: Request, exc: APIError) -> JSONResponse:
    known = _DATABASE_ERRORS.get(str(getattr(exc, "code", "")))
    if known:
        return _json(known.status_code, known.detail, known.headers)
    logger.error("Unexpected database error: %s", exc)
    return _json(500, "Internal server error")


async def handle_unexpected_error(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error", exc_info=exc)
    return _json(500, "Internal server error")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, handle_app_error)
    app.add_exception_handler(APIError, handle_database_error)
    app.add_exception_handler(Exception, handle_unexpected_error)
