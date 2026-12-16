# Compass for Organisers

The organiser (partner) portal: trip operators log in, get their business verified, list trips, add
dated departures, see who has booked and what they will be paid. The Compass team's admin panel
lives here too, at `/admin`. Next.js 16 (App Router), React 19, Tailwind 4 and TanStack Query.
All data comes from the Compass API in `../backend`.

## Run it

Start the API first (`cd ../backend && npm run dev`, port 4000), then:

```bash
npm install
cp .env.example .env.local   # API_URL=http://localhost:4000
npm run dev                  # http://localhost:3000
npm run typecheck            # generates route types, then tsc
npm run lint
npm run build
```

Log in with the demo organiser's number **98110 22334**. In development the API sends no SMS: the
login screen shows the code. Any other number can sign up as a new organiser at `/join`.

Log in with **98000 00001** for the admin panel (the demo Compass team account).

GitHub Actions (`.github/workflows/ci.yml`) runs the typecheck, lint and build on pushes to `main`
and `develop` and on pull requests.

## How it talks to the API

The browser never sees the API's tokens. The portal's own server keeps them in httpOnly cookies
(`compass_at`, `compass_rt`) and forwards requests:

- `POST /api/auth/otp`, `/api/auth/verify`, `/api/auth/logout`: sign in and out; `verify` sets the cookies.
- `/api/v1/*` is passed to `API_URL/v1/*` with the access token. When it has expired, the server
  refreshes it once and retries; if that fails, the cookies are cleared and the page goes to `/login`.
- `/uploads/*` (trip photos) is rewritten to the API.

`src/proxy.ts` sends anyone without a session to `/login?next=…`. After logging in, admins go to
`/admin`, organisers to the portal, and everyone else to `/join` to add their business. A new
organiser then lands on `/application` to upload business documents: until Compass approves them,
a banner says so and trips can't be submitted.

## Pages

| Path | What it is |
| --- | --- |
| `/login`, `/join` | Phone and code; business details and the organiser agreement |
| `/application` | Business verification: PAN, proof of business, bank proof (tourism registration optional), submit, the team's note if rejected |
| `/` | Overview: stats, upcoming departures, next payouts, what one seat pays |
| `/trips` | Trips with status tabs (all, live, in review, drafts) |
| `/trips/new`, `/trips/[id]` | Step 1: details, photos, itinerary, what's included |
| `/trips/[id]/departures` | Step 2: dates, seats and price, with a payout preview |
| `/trips/[id]/cancellation` | Step 3: refund rules (read-only unless Compass turned on custom rules for the organiser) |
| `/trips/[id]/review` | Step 4: what's missing, summary, submit |
| `/bookings` | Upcoming and past departures |
| `/departures/[id]` | Traveller list, trip leader and WhatsApp group link, CSV export |
| `/legal/[slug]` | Public policy pages (`organiser-terms`, `privacy`, …) |
| `/admin` | Admin panel home: what is waiting for the team |
| `/admin/organisers`, `/admin/organisers/[id]` | Applications by status; documents, approve or reject with a note, own cancellation rules on/off |
| `/admin/trips`, `/admin/trips/[id]` | Trips waiting for review (and live, drafts); the whole trip, approve or send back with a note |
| `/admin/refunds` | Cancellation requests: approve with the quoted or a changed refund, or reject with a note |
| `/admin/help`, `/admin/help/[id]` | Travellers' help requests: reply, close |

## Layout

```
src/
  proxy.ts                 redirect to /login without a session
  app/api/                 auth routes and the /api/v1 forwarder (server only)
  app/(portal)/            pages behind login, with the sidebar shell
  app/admin/               the Compass team's panel (admin role only), its queries and pieces
  app/login, join, legal/  public pages
  components/              UI pieces (buttons, fields, tables, status badges, payout breakdown)
  lib/                     API client, query keys, API types, formatting (India time, ₹)
  lib/server/session.ts    cookies and token refresh
```

`next.config.ts` turns on Cache Components, so anything that reads the URL or the current time
on the client sits inside `<Suspense>`, and layouts always render their children. See
`AGENTS.md`: this Next.js version differs from older docs, and its guides are in
`node_modules/next/dist/docs/`.

## Not done yet

The payouts page, enquiries, reviews, cancelling a departure, and staff invites. These need backend work first (see `../backend/README.md`).
