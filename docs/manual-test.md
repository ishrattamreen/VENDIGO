# Manual test checklist

Do the automated checks first; they take a minute and catch most mistakes.

## 0. Automated checks

```bash
cd frontend && npm test && npm run lint && npm run build          # unit/component tests, lint, production build
cd backend  && pytest -q && ruff check . && ruff format --check . # API tests, lint, format
python3 scripts/check_contract.py                                  # frontend and backend still agree (run `npm ci` in frontend/ first)
docker run -d --name vg-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:17
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres bash scripts/db_test.sh   # security rules (throwaway DB!)
cd frontend && npm run e2e:install && npm run e2e                  # browser tests against the mock backend
```

## 1. The interface, no backend needed

`cd frontend && npm run dev:mock`, open http://localhost:5173. Any phone number works; the code is **123456**.

| Do this | You should see |
| --- | --- |
| Open `/inventory` while signed out | Sent to the login screen |
| Login tab, enter a phone, "Send verification code", then code `000000` | Error "OTP verification failed..." and you stay on the code screen |
| Same phone, code `123456` | Overview with 3 registered vendors, 2 notifications in the sidebar |
| Vendor Dashboard, "Go Offline" then "Go Live" | Button flips each time; Digital Ghanti gains "Your cart is now offline/live!" |
| Inventory, add "Fresh carrots", 25, 10 | New row `₹25/unit`, `10 available`; notification "Fresh carrots added to your inventory." |
| Inventory, leave a field empty and submit | Browser alert "Please fill in all product details." |
| Marketplace, search "snacks" | Only Street Snacks Hub, with a disabled "Currently offline" button |
| Marketplace, "Request a stop" on Lakshmi Fruit Corner | Request Stop lists "Stop request sent to Lakshmi Fruit Corner in Hitech City." |
| Marketplace, "Request a stop" on your own cart | Red message "You can't request a stop from your own cart." |
| Live Map | Map with 3 markers, "DEMO LOCATIONS" pill, the sample-coordinates note |
| Digital Ghanti, "Clear all" | "You're all caught up! No notifications right now." |
| Reload the page | Still signed in |
| Sign out, then Back | Login screen, no data visible |
| Sign out, "Create account" tab, code `123456` | "Phone verified!" then "Meet your new storefront."; after the form, the Overview shows "Products listed 0" and the Vendor Dashboard shows your shop name |

## 2. The real stack

1. Database: follow `supabase/README.md` (local: `supabase start`). Note the API URL and anon key.
2. `backend/.env` from `backend/.env.example`; then `cd backend && uvicorn app.main:app --reload --port 8000`.
3. `frontend/.env` from `frontend/.env.example`; then `cd frontend && npm run dev`.
4. Repeat the table above with the real login (test numbers from `supabase/config.toml`: `+919999999901`, code `123456`). Differences: no demo vendor for your own account at first (create one via "Create account"), and the marketplace shows the two seeded demo vendors.

Quick API checks (replace `$TOKEN` with `access_token` from verify-otp):

```bash
curl localhost:8000/health
curl -i -X OPTIONS localhost:8000/api/v1/vendors/me -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET"   # allow-origin present
curl -X POST localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '{"phone":"+919999999901"}'
curl -X POST localhost:8000/api/v1/auth/verify-otp -H "Content-Type: application/json" -d '{"phone":"+919999999901","token":"123456"}'
curl localhost:8000/api/v1/vendors/me -H "Authorization: Bearer $TOKEN"      # 404 until a profile exists
curl -X POST localhost:8000/api/v1/auth/refresh -H "Content-Type: application/json" -d '{"refresh_token":"garbage"}'   # 401, not 500
```

## 3. Privacy spot-check (two users)

Sign in as `+919999999901` in one browser and `+919999999902` in a private window; create a vendor for each.
- Each sees the other in the Marketplace, but neither can see the other's inventory or notifications.
- Open the browser dev tools, Network tab, on the Marketplace: the vendor list must contain no phone numbers.
- User 1 goes live; user 2 requests a stop; user 1's Digital Ghanti shows "<shop> asked you to stop." after up to 30 seconds.
- User 1 goes offline; user 2 requesting a stop now shows "That vendor is not live right now."

## 4. Known limits (not bugs)

Map positions and distances are sample data. Tokens live in `sessionStorage`. OTP requests rely on Supabase's built-in rate limits.
Notifications refresh every 30 seconds rather than instantly.
