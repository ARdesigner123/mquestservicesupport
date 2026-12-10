# MQuest Service Support

A web app for MQuest's service requests:

| Page | Who | What it does |
|---|---|---|
| `/` Home | Everyone | Start a service call, track a request, systems MQuest supports |
| `/service-call` | Customers | Service Call form with organisation auto-fill and **"Submitted before?"** – reload your last details |
| `/track` | Customers | Status of a request (needs CSR No **and** email) |
| `/staff` | MQuest staff | Dashboard: all calls, filters, search, summary numbers, most common faults |
| `/staff/calls/[csr]` | MQuest staff | Assign engineer / status + Engineer Post-Service Report (auto parts list, rating, signature) |
| `/staff/templates` | MQuest staff | Every customer's saved template (what they submitted last), searchable |
| `/staff/customers` | MQuest staff | Edit the Customer List that drives auto-fill |
| `/staff/export` | MQuest staff | Download everything as an Excel `.xlsx` (Service Calls, Post-Service Reports, Customer Templates, Customers) |

**Stack:** Next.js 16 (App Router) · Neon Postgres · Auth.js (Google sign-in) · Tailwind CSS 4 · hosted on Vercel. All free tiers.

---

## 1. Run it on your computer

```bash
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run db:setup                # creates the tables + loads the 15 customers
npm run dev                     # http://localhost:3000
```

### Create a staff login (email + password)

```bash
npm run staff:add
```

It asks for the email, a name and a password (at least 10 characters; the password is hidden while you type).
The password is saved in the database only as a salted **scrypt hash** – nobody, including you, can read it back.
Because it is saved in your Neon database, the same login works on your computer **and** on the live Vercel site.
Run it again with the same email to reset a password. To remove someone: `UPDATE staff_users SET active = false WHERE email = '...'` in the Neon SQL editor.

Then click **Staff login** (top right of the home page).

## 2. Create the database (Neon)

1. Sign in at <https://console.neon.tech> → **New project** (region: *AWS Asia Pacific (Singapore)*).
2. **Connection Details** → choose **Pooled connection** → copy the string. It ends with `?sslmode=require` – keep that.
3. Paste it into `.env.local` as `DATABASE_URL`, then run `npm run db:setup`.

## 3. Google sign-in

1. <https://console.cloud.google.com> → create a project → **APIs & Services → OAuth consent screen** (External, app name "MQuest Service Support").
2. **Credentials → Create credentials → OAuth client ID → Web application**.
3. Authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-PROJECT.vercel.app/api/auth/callback/google` (and your own domain later)
4. Copy the Client ID / Secret into `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.
5. Create `AUTH_SECRET` with `npx auth secret` (or `openssl rand -base64 32`).

Staff access is controlled by `STAFF_EMAILS` (comma separated) and/or `STAFF_DOMAIN` (e.g. `mquest.com.sg`). Customers can also use Google, but only to load their own saved details.

## 4. Deploy to Vercel (HTTPS)

1. <https://vercel.com/new> → import this GitHub repo (framework is detected automatically).
2. **Settings → Environment Variables**: add `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `STAFF_EMAILS`, `STAFF_DOMAIN` (Google values are optional if you only use email + password).
3. Deploy. Vercel gives the site a free TLS certificate, so it is served over **https://** and `http://` is redirected. The app also sends an HSTS header so browsers always use HTTPS.
4. Tip: in Vercel → Integrations you can also add Neon directly, which fills in `DATABASE_URL` for you.

---

## How "Submitted before?" works

Every time a customer submits, their contact details, organisation, last system/equipment/location are saved (or updated) in `customer_profiles`, keyed by email. Next time they can reload them by:

- **Continue with Google** – the email is verified by Google, details load automatically; or
- **Use my last CSR No** – type the email **plus** one of their previous CSR numbers.

Asking for proof stops a stranger from typing someone else's email to see their details. Whatever the customer changes is saved again on submit.

## Security measures

- **HTTPS only** (Vercel TLS) + `Strict-Transport-Security` (HSTS preload), `upgrade-insecure-requests`.
- **Content-Security-Policy** with a fresh nonce per request (`proxy.ts`) – blocks injected scripts; `frame-ancestors 'none'` + `X-Frame-Options: DENY` stop click-jacking.
- Other headers: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, no `X-Powered-By`.
- **Staff login**: email + password (salted scrypt hashes, constant-time compare, same response for unknown emails) – locked for 15 minutes after 5 wrong tries per account, 20 per network. Every sign-in and failed attempt is written to `audit_log`.
- **Staff area** can also be opened with a Google account whose email Google has verified **and** that is on the staff list. Checked in the proxy, on every page and again inside every server action / download. Sessions expire after 8 hours. Staff pages are `no-store` and `noindex`.
- **Input validation** with Zod on the server for every field (types, lengths, allowed choices, phone/email formats). Control characters stripped.
- **SQL injection**: only parameterised queries (`$1, $2…`), never string-built SQL.
- **CSRF**: Next.js Server Actions check the request origin; Auth.js uses CSRF tokens.
- **Rate limiting** (stored in Postgres, works across serverless instances): submit 6 / 10 min, template lookup 8 / 15 min, tracking 20 / 15 min per IP. IPs are hashed, not stored.
- **Bot honeypot** field on the form.
- **No enumeration**: tracking and template lookups need CSR No + email and give the same message for every miss.
- **Privacy**: the public form only exposes organisation address/site/department. Contact persons and phone numbers of other customers are never sent to the browser. PDPA consent checkbox.
- **Excel export** neutralises formula injection (cells starting with `= + - @` are prefixed with `'`), and is written with a small built-in writer (no vulnerable spreadsheet libraries – `npm audit` reports 0 vulnerabilities).
- **Audit log** table records staff updates, report submissions and exports.
- **Database**: Neon encrypts data at rest; connections use TLS (`sslmode=require`). Secrets live only in environment variables (`.env*` is git-ignored).

## Before going live – please confirm with MQuest

- **Customer List**: the sheet had no Site / Department / Contact Person columns and the Decision Maker / Phone columns were empty. The seed (`db/seed.sql`) fills them from past service calls where possible and uses "Library Operations" as a sample department. Fix them in **Staff → Customers**.
- **Fault lists**: only Library Gantry faults come from MQuest data; the other 6 systems use placeholder lists (`lib/catalog.ts`).
- **Parts to bring per fault** are suggestions (`lib/catalog.ts` → `KIT`).
- **Engineer names** are in `lib/catalog.ts` → `ENGINEERS`.

## Possible next steps

- Email the CSR number / PDF report to the customer (e.g. Resend free tier).
- Photo/video uploads (e.g. Vercel Blob).
- Nightly backup to Google Sheets.

## Project layout

```
app/                 pages, server actions (app/actions), staff area (app/staff)
components/          UI (ServiceCallForm, TrackForm, staff/ReportForm, …)
lib/                 db, validation, catalog (answer lists), security, xlsx writer
db/schema.sql        tables          db/seed.sql   customer list
proxy.ts             CSP nonce + staff route guard
auth.ts              Google sign-in, staff roles
```
