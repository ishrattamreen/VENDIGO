# API contract (v1)

Base path `/api/v1`. Everything except `/auth/register`, `/auth/login`, `/auth/verify-otp`,
`/auth/refresh` and `/auth/logout` needs `Authorization: Bearer <access_token>`. The frontend (`frontend/src/features/*/api.js`)
and the mock backend (`frontend/src/lib/mockApi.js`) are written to this table.

**Status:** every row below exists in `backend/`.

| Method & path | Body | Returns | Status |
| --- | --- | --- | --- |
| POST `/auth/register` | `{ phone }` | `{ message }` | exists |
| POST `/auth/login` | `{ phone }` | `{ message }` | exists |
| POST `/auth/verify-otp` | `{ phone, token }` (6 digits) | `{ access_token, refresh_token, token_type, expires_in, user }` | exists |
| POST `/auth/refresh` | `{ refresh_token }` | same as verify-otp (old refresh token stops working) | exists (task 4) |
| POST `/auth/logout` | `{ refresh_token }` (no `Authorization` needed; idempotent) | `{ message }` | exists (task 4) |
| GET `/auth/me` | | `{ id, phone }` | exists |
| POST `/vendors/register` | `{ display_name, vendor_category, locality }` (locality = a name, created if new; `locality_id` also accepted, not both) | vendor (201) | exists (task 5) |
| GET `/vendors/me` | | vendor, or 404 if no profile | exists (task 5) |
| PUT `/vendors/me` | any of `{ display_name, vendor_category, locality }` | vendor | exists (task 5) |
| PUT `/vendors/me/availability` | `{ is_live }` (adds a notification) | vendor | exists (task 6) |
| GET `/vendors` | | public vendor[] (everyone, caller's own cart first; no phone/verification data), with `products` | exists (task 6) |
| GET `/inventory` | | item[] (newest first) | exists (task 5) |
| POST `/inventory` | `{ product_name, category, indicative_price_inr, quantity_value, quantity_unit }` (or `product_id` instead of name/category); product found case-insensitively or created | item (201) | exists (task 5) |
| PUT `/inventory/{id}` | any of `quantity_value, quantity_unit, indicative_price_inr, availability_status, price_type` | item | exists |
| DELETE `/inventory/{id}` | | `{ message }` | exists |
| GET `/stop-requests` | | `{ id, vendor_id, vendor_name, vendor_area, created_at }[]` (requests I sent, newest first) | exists (task 6) |
| POST `/stop-requests` | `{ vendor_id }` | stop request (201); 400 if own cart or vendor offline, 404 if unknown. Notifies both vendors. | exists (task 6) |
| GET `/notifications` | | `{ id, message, created_at }[]` newest first | exists (task 6) |
| DELETE `/notifications` | | `{ message }` (clears all of mine) | exists (task 6) |

**vendor** = `{ id, display_name, vendor_category, locality, locality_id, is_live, latitude, longitude, profile_status, products? }`
(`products` is a comma-separated string of the vendor's inventory names, list endpoint only).
**item** = `{ id, product_id, product_name, category, indicative_price_inr, quantity_value, quantity_unit, availability_status, price_type, last_updated_at }`.

Server-created notifications (the UI has no "create notification" action; the other vendor also gets
`<requester> asked you to stop.` for a stop request):
`Welcome to VENDIGO!` and `Your marketplace is ready.` on registration; `Your cart is now live!` /
`Your cart is now offline.`; `<product> added to your inventory.`; `Stop request sent to <vendor> in <area>.`

Coordinates are sample data (the UI says so); there is no browser geolocation.

## Session lifecycle

1. `register`/`login` -> SMS code; `verify-otp` -> `access_token` + `refresh_token`.
2. The frontend sends `Authorization: Bearer <access_token>` on every call.
3. On a 401 the frontend calls `/auth/refresh` once (shared by concurrent requests), stores the new
   pair and retries. If refresh fails, it clears the tokens and returns to the login screen.
4. `logout` revokes the session using only the refresh token, so it works after the access token expired.

Errors are always `{ "detail": "<message>" }`: 401 bad/expired credentials, 409 duplicate, 422 invalid
input, 502 the auth service (Supabase) is unreachable.

The database behind this (tables, security policies, demo data) is in `supabase/`; see `supabase/README.md`.

## Keeping the frontend and backend in sync

`python3 scripts/check_contract.py` reads both codebases and fails if they disagree: a URL the frontend calls
that the backend lacks, a field the frontend sends that the backend does not accept (or a required one it
omits), a response field the frontend reads that the backend does not return, or a different OTP length or
phone format. It also runs the mock backend and fails if the mock answers with different fields than the real API
(needs `npm ci` in `frontend/` first). It runs in CI. When you change an endpoint, update this table and the mock (`frontend/src/lib/mockApi.js`).
