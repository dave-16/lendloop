# LendLoop

A community equipment lending marketplace built for the Fluence International full-stack engineering assignment. Members can share equipment, request borrowing dates, approve or decline requests and record returns. No payment processing is required.

## Application Preview

### Landing page

![LendLoop Landing Page](docs/screenshots/land1.png)

### Equipment marketplace

![LendLoop Marketplace](docs/screenshots/land2.png)

## Features

- Public catalog exposing available tool names and categories only.
- Clerk sign-in and authenticated equipment CRUD, category/search filters, photo upload and personal listings.
- Borrowing requests with date validation, overlap prevention and overdue handling.
- Owner approval, decline and return actions; borrower and lender dashboards.
- Administrator moderation, all-loan visibility, trusted lender management and analytics.
- Reactive in-app notifications and daily overdue reminders orchestrated by n8n.

## Architecture

```mermaid
flowchart LR
    Browser[Next.js / React] --> Clerk[Clerk authentication]
    Browser --> Convex[Convex queries and mutations]
    Clerk -->|JWT| Convex
    Convex --> DB[(Convex database and storage)]
    Convex --> Queue[Transactional event outbox]
    Queue -->|Signed webhook / retry| N8N[n8n loan events]
    N8N -->|Signed writeback| HTTP[Convex HTTP actions]
    Daily[n8n daily schedule] -->|Signed GET and POST| HTTP
    HTTP --> DB
    N8N -->|Failure| Errors[n8n error monitoring]
    Daily -->|Failure| Errors
    DB -->|Reactive query| Browser
```

Next.js App Router, React, TypeScript, Tailwind CSS and Recharts provide the frontend. Convex owns business rules, database state, image storage, scheduled retries and HTTP endpoints. Clerk supplies identity; authorization is enforced by Convex. n8n handles event notifications and scheduled reminders. The notification provider is a mock writeback to the in-app notification table, not an external email service.

## Local setup

### Prerequisites

- Node.js 22 LTS or compatible newer version, npm, Git.
- Docker Desktop with Compose (Windows/macOS; see Linux networking note below).
- A Clerk development application (free account). Convex can run locally without an account.

### 1. Clone and install

```sh
git clone https://github.com/dave-16/lendloop.git
cd lendloop
npm ci
```

### 2. Configure Clerk

Create a Clerk application and enable the desired sign-in methods. In Clerk's JWT Templates, create the Convex template named `convex` using its standard audience configuration. Copy the frontend API/issuer URL and development publishable and secret keys from Clerk. Copy `.env.example` to `.env.local` (`copy .env.example .env.local` in Windows CMD, or `cp .env.example .env.local` in a Unix shell). Replace the Clerk placeholders. Convex CLI manages its own deployment configuration and public URL; do not overwrite those values after initialization.

### 3. Start Convex (terminal 1)

```sh
npx convex dev
```

Choose a local deployment when prompted. Keep this terminal running. The tested local backend uses port 3210 and HTTP actions port 3211. If different ports are assigned, adjust the relevant URLs. In a separate terminal, configure the issuer with your own Clerk URL:

```sh
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://YOUR-INSTANCE.clerk.accounts.dev
```

### 4. Configure integration secrets (terminal 3)

Copy `.env.n8n.example` to `.env.n8n`. Generate two independent secrets by running the following command twice:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put one generated value into each variable in `.env.n8n`. Never commit this file. Set the same values in Convex using:

```sh
npx convex env set --from-file .env.n8n
npx convex env set N8N_WEBHOOK_URL http://127.0.0.1:5678/webhook/lendloop-loan-events
```

### 5. Start n8n and import workflows

```sh
docker compose up -d
docker compose ps
```

Open http://localhost:5678 and create your local n8n owner account. Import the three JSON files from `n8n/workflows/` using the workflow editor's Import from File option:

1. `error-monitoring.json`
2. `loan-event-notifications.json`
3. `daily-overdue-reminders.json`

In each of the two business workflows, open Settings and select **LendLoop - Error Monitoring** as the Error Workflow, even if a reference was imported. Save successful and failed production executions for local testing. Save/publish the workflows (activate the webhook and schedule). Imported files are intentionally inactive by default. The production webhook path is `/webhook/lendloop-loan-events`; the reminder schedule is 09:00 UTC daily. Do not use the temporary test webhook URL in Convex.

Docker Compose sets `CONVEX_HTTP_URL=http://host.docker.internal:3211`, enables the built-in `crypto` module and permits Code nodes to read environment variables. Docker Desktop provides this hostname; on Linux it may require an `extra_hosts` mapping for `host.docker.internal:host-gateway` and a host-reachable Convex HTTP listener. The tested configuration is Windows with Docker Desktop. If using hosted Convex, replace this URL and provide a publicly reachable HTTPS n8n webhook rather than localhost.

### 6. Start the frontend (terminal 2)

```sh
npm run dev
```

Open http://localhost:3000. Sign in with two different test accounts. Each new user is registered with the default `user` role. For local administrator testing, open the Convex dashboard (URL printed by the CLI), locate the intended account in `users`, and set its `role` to `admin` using the trusted developer dashboard. Never expose role assignment as a public mutation. Use the administrator interface to mark a separate member as a trusted lender.

## Configuration reference

| Variable | Location | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | Clerk frontend key |
| `CLERK_SECRET_KEY` | `.env.local` | Clerk server key |
| `CONVEX_DEPLOYMENT` | `.env.local`, CLI-managed | Convex deployment identifier |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local`, CLI-managed | Convex client deployment URL |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | `.env.local`, CLI-managed | Convex HTTP actions base URL |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex environment | Trusted JWT issuer |
| `CONVEX_TO_N8N_SECRET` | Convex and `.env.n8n` | Signs Convex outgoing webhook |
| `N8N_TO_CONVEX_SECRET` | Convex and `.env.n8n` | Signs n8n HTTP requests |
| `N8N_WEBHOOK_URL` | Convex environment | Production n8n webhook endpoint |
| `CONVEX_HTTP_URL` | Docker Compose | Convex HTTP actions base URL |

## Automation and security

The loan mutations enqueue events transactionally with the state change. A scheduled worker claims queued events with a lease, signs the payload and checks the acknowledgement. Failures are retried with exponential backoff (five attempts maximum), and a minute-based cron picks up due events and expired leases. An event ID identifies each loan lifecycle event. Failed events remain inspectable in `automationEvents`.

n8n authenticates the exact body before parsing it. Both directions use HMAC-SHA256 over timestamp, uppercase method, path (including query if present) and raw body, joined by newline characters. Requests outside a five-minute clock window are rejected. The two independent secrets are stored in environment variables; comparisons use timing-safe verification. HTTP redirects are disabled and request sizes and timeouts are bounded. This limits replay risk but does not guarantee single use of a signature within its validity window; idempotent writes prevent duplicate side effects.

| Endpoint | Purpose |
| --- | --- |
| n8n `POST /webhook/lendloop-loan-events` | Receive signed loan events |
| Convex `POST /automation/notifications` | Record mock notification from stored event ID |
| Convex `GET /automation/overdue` | Fetch eligible overdue loans |
| Convex `POST /automation/reminders` | Record a reminder and update last-reminder time |

Notification writes use deterministic keys (`notification:<eventId>` and `overdue:<loanId>:<UTC date>`). Convex transactional checks prevent duplicate records and reminders. Overdue reminder writeback revalidates eligibility. n8n retries reminder writes and the error workflow produces a structured, sanitized failure record visible in executions. It is not an external alerting system and cannot run when n8n itself is offline.

Authorization is enforced in backend functions: identity comes from verified Clerk tokens; owner-only mutations and admin-only operations are checked server-side. Public queries return a minimal projection; private queries are scoped to the authenticated member. Archived listings preserve loan history. Images are size/type checked, ownership checked before attachment, and compressed on the client. Category imagery is illustrative, not a photo of a specific listing. Storage URLs should be treated as shareable links, not private access tokens.

## Verification

```sh
npx tsc --noEmit
npm run build
```

Manual acceptance checks (use two test accounts plus an administrator):

- Signed-out catalog shows names/categories only. Sign in, create, edit and archive a tool; test photo upload, replacement and removal.
- Request a tool as another user, approve/decline as owner, record return, and verify notifications. Try overlapping dates and unauthorized mutations.
- Verify non-admin users cannot access administrator operations, even through direct backend calls.
- Create an overdue test loan using local developer data; run the reminder workflow twice and check that only one reminder exists for that UTC date.
- Stop n8n (`docker compose stop n8n`), create a valid loan request, inspect its pending outbox event and failed attempt, then restore n8n (`docker compose start n8n`). Verify automatic delivery and exactly one notification.
- Send an invalid webhook locally: `curl -i -X POST http://127.0.0.1:5678/webhook/lendloop-loan-events -H "Content-Type: application/json" -H "x-lendloop-timestamp: 0" -H "x-lendloop-signature: invalid" -d "{}"`. Expect rejection (currently HTTP 500 from the throwing verification node) and an error-monitoring execution.
- Check mobile/desktop layouts, dialogs and notification navigation. Return or archive test fixtures as appropriate.

Development verification: TypeScript compilation (`npx tsc --noEmit`) and the production build (`npm run build`) passed successfully, including after the final category navigation update. Signed HTTP endpoint rejection checks, event delivery, daily reminders, error workflow execution and outage recovery were tested during development. Outage recovery was manually confirmed. Fresh-instance installation and workflow import, production runtime smoke testing and the full manual acceptance checklist remain to be independently verified. No automated test suite is claimed here.

## Production considerations

Use production Clerk keys, managed Convex and TLS-protected n8n with restricted ingress. Move signing secrets to managed credentials or a secret manager; limit Code node environment access and execution data retention. Add external uptime monitoring, alerts, dead-letter replay tooling, rate limits, load tests and automated integration tests. Avoid retaining signed headers or personal payloads in execution history longer than needed. Add image malware scanning, orphan cleanup and access-controlled media delivery where necessary. Consider batching/pagination for large catalogs and reminder workloads. Real notification delivery should use a provider with its own idempotency support. A missed daily schedule during a prolonged outage requires a catch-up mechanism or manual rerun. Return explicit 401 responses for invalid HMAC rather than generic workflow errors in a hardened deployment.

## Repository layout

- `app/`: pages, dashboard, components and styles.
- `convex/`: schema, authorization, business logic, storage, HTTP actions and retry worker.
- `public/images/`: generated illustrative equipment imagery.
- `docs/screenshots/`: application previews displayed in this README.
- `n8n/workflows/`: sanitized importable automation definitions.
- `docker-compose.yml`: local automation service and persistent volume.
- `.env.example`, `.env.n8n.example`: safe configuration templates.
