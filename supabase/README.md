# Database (Supabase)

VENDIGO stores everything in a Supabase project: phone login (Auth) and Postgres tables.
The schema lives here as SQL so anyone can recreate it.

| File | What it is |
| --- | --- |
| `migrations/*.sql` | Apply in filename order. `...01` core tables; `...02` stop requests, notifications and the `create_stop_request()` function |
| `seed.sql` | Demo localities, products, two demo vendors with stock |
| `config.toml` | Settings for the local stack, including test phone numbers |

> The schema was **reconstructed from the backend code**; the original was never committed. If your project
> already has these tables, compare before applying (`supabase db diff`, or the dashboard's table editor).

## Option A: local (free, needs Docker)

```bash
npm i -g supabase            # or: brew install supabase/tap/supabase
supabase start               # applies migrations + seed; prints API URL and the anon key
```

Put the printed `API URL` and `anon key` in `backend/.env` (`SUPABASE_URL`, `SUPABASE_KEY`).
Log in with phone `+919999999901`, code `123456` (from `config.toml`; use `+919999999902` to register a second user).

## Option B: your own hosted project (free tier)

1. Create a project at supabase.com.
2. Apply the schema: SQL Editor, run each file in `migrations/` in order, then `seed.sql`.
   (Or `supabase link --project-ref <ref>` and `supabase db push`.)
3. Authentication -> Providers -> Phone: enable it. For real SMS you must connect a provider such as Twilio.
   For development use the "test phone numbers and OTPs" setting instead: add a number with a fixed 6-digit code.
4. Project Settings -> API: copy the project URL and the **anon** key into `backend/.env`.
   Never use the `service_role` key: row-level security depends on user tokens.

## Notes

- Free projects pause after about a week of inactivity; unpause from the dashboard.
- Other vendors are visible to signed-in users only through the `vendors_public` view (no phone numbers or
  verification data). A vendor's own row, and their inventory, are readable and writable only by them.
- Stop requests are created only by the `create_stop_request()` database function: it is the one place allowed to write
  into another vendor's notifications, and it re-checks every rule (own cart, vendor exists and is live) itself.
