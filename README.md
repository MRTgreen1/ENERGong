# EnerGong

![CI](https://github.com/MRTgreen1/ENERGong/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

EnerGong is a local, peer-to-peer energy marketplace prototype built for the **Wollongong Energy Equity Challenge**. Residents, businesses, and shared batteries with surplus solar or generation can list it for other locals to buy — using notional energy credits — so the benefits of local generation reach people who can't put solar on their own roof.

## Problem

Rooftop solar is unevenly accessible: renters, apartment residents, and lower-income households often can't install their own panels or batteries, so they miss out on the falling cost of local solar generation while still paying full price on the grid. Meanwhile, neighbours and local businesses with solar frequently generate more than they use. Wollongong's postcode-level electricity data shows this consumption mix varies significantly by suburb — but there's no easy way for a household with a deficit to buy directly from a neighbour with a surplus.

## Solution

EnerGong lets users track their generation vs. usage for the day, and turns any surplus into a listing on a local marketplace. Other users — including a "shared battery" persona — can buy that surplus as notional energy credits. When no listing on the marketplace suits a user in genuine need, they can raise a request to the **Energy Bank**, where an authorised reviewer (NGO/council role or superuser) approves or rejects it. A lightweight, transparent **Community Priority** score nudges the marketplace toward buyers without rooftop solar, buyers in deficit, and local/community-sourced listings — so equity is a visible, explainable ranking, not a black-box algorithm.

## Key Features

| Feature | Description |
|---|---|
| Energy dashboard | Today's generation, usage, surplus/deficit, and net position at a glance |
| Solar generation/usage chart | Time-series view of production vs. household usage |
| Peer-to-peer marketplace | Browse and buy listings from residential, commercial, industrial, or battery sellers |
| Listings | Create a listing for your surplus (or stored battery) energy at your own price |
| Battery energy sharing | A `BATTERY` peer type lets a shared/community battery persona list stored energy — a bookkeeping abstraction, not real hardware control |
| Grid sale (notional) | Sell surplus "to the grid" as a notional transaction, not a real electricity settlement |
| Transactions & energy credits | Full history of trades and grid sales, backed by an energy-credit ledger |
| Energy Bank | Request support (with an urgency level) when the marketplace can't cover a need; authorised reviewers approve or reject each request |
| Community Priority | Transparent, additive scoring (no rooftop solar, energy deficit, same postcode, community source) that ranks marketplace listings for equity-relevant buyers |
| Wollongong postcode data | 2021/22 council electricity consumption stats per postcode, for local context |

## How It Works

```
User
  → EnerGong frontend (React)
    → FastAPI backend (/api/v1)
      → energy data (mock smart-meter simulator)
      → marketplace / grid-sale / Energy Bank logic
      → transaction + energy-credit ledger
  → other user (buyer / reviewer)
```

Physical electricity is never routed, metered, or settled by EnerGong — it still flows over the existing grid exactly as it does today. What EnerGong moves is a **notional credit**, recorded as a `Transaction`, representing an agreement to trade locally available energy.

## Local / Wollongong Context

The backend imports the Wollongong LGA's **2021/22 electricity consumption dataset** (from `data/Wollongong LGA electricity consumption 21-22.xlsx`, extracted once into a checked-in JSON) covering 19 postcodes, split into domestic, commercial, and industrial MWh and customer counts. This is **historical, community-level council data — not individual smart-meter readings** — and is used to:

- show local context on a user's dashboard (e.g. relative local demand for their postcode)
- power a "Suburb energy profile" comparison across postcodes (domestic/commercial/industrial mix, MWh per customer)
- feed the Community Priority scoring described above

There is no scientifically validated "equity index" — the scoring is a small, fixed set of additive rules, chosen to be easy to read and audit, not a modelled or weighted metric.

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 19, TanStack Router/Query/Table, shadcn/ui, Tailwind CSS v4, Vite |
| Backend | FastAPI, SQLModel, Alembic, PostgreSQL |
| Auth | JWT (PyJWT + pwdlib/argon2) |
| API client | Auto-generated from the backend's OpenAPI schema via `@hey-api/openapi-ts` |
| Energy data | Simulated via a mock provider (pluggable interface; no live smart-meter/utility integration is used) |
| Testing | pytest (backend), Playwright (frontend E2E) |
| Package managers | uv (Python), bun (JS) |
| Dev environment | Docker Compose (+ Adminer, Mailcatcher) |
| CI | GitHub Actions (`ci.yml`, `pre-commit.yml`) |

## Project Structure

```
backend/
  app/
    api/routes/       # login, users, marketplace, grid, dashboard, energy_bank, ngo, pricing, profile, community
    models.py          # SQLModel domain models (energy readings, listings, transactions, credits, requests, battery, profiles, postcode stats)
    services/           # marketplace, pricing, dashboard, community priority/impact, energy providers (mock)
    seed/                # generated Wollongong postcode dataset (JSON)
  scripts/               # one-off extraction: spreadsheet -> seed JSON (extract_postcode_energy_stats.py)
  tests/                 # pytest suite (routes, models, services, scripts)
frontend/
  src/
    routes/            # TanStack Router pages: dashboard, marketplace, my-energy, energy-bank, transactions, settings, admin
    components/         # feature components (Marketplace, EnergyBank, Common, ui)
    client/              # generated OpenAPI client
  tests/                 # Playwright E2E specs
data/                    # source Wollongong electricity dataset (.xlsx)
scripts/                 # repo-level helpers: OpenAPI client generation, test runners, release notes
```

## Running Locally

**Prerequisites:** Docker + Docker Compose (recommended), or [uv](https://docs.astral.sh/uv/) + [bun](https://bun.sh/) for running services outside Docker. A `traefik-public` external network is expected: `docker network create traefik-public` if it doesn't exist.

```bash
make env               # copy .env.example -> .env (fill in secrets as needed)
make dev                # start the full stack via docker compose watch
```

This brings up:

- Frontend — http://localhost:5173
- API docs — http://localhost:8000/docs
- Adminer (DB UI) — http://localhost:8080
- Mailcatcher — http://localhost:1080

To run backend/frontend outside Docker instead:

```bash
make dev-backend        # cd backend && uv run fastapi run --reload app/main.py
make dev-frontend       # cd frontend && bun run dev (needs frontend/.env with VITE_API_URL=http://localhost:8000)
```

**Database:**

```bash
make migrate            # alembic upgrade head
make seed               # seed demo data (users, readings, listings, Energy Bank requests, postcode stats)
make reset-db           # drop volumes, recreate DB, re-run migrations (destructive)
```

The Energy Bank / marketplace pricing is configured via the root `.env` — see `REFERENCE_ENERGY_PRICE`, `PRICE_BAND_PERCENTAGE`, and `NETWORK_FEE`. Energy readings always come from the mock provider; there is no live energy-data integration in use.

## Testing

```bash
make test               # backend pytest (via Docker: spins up DB + mailcatcher, runs pytest, tears down)
make test-backend        # same as above
make test-frontend       # builds Docker images, runs Playwright E2E tests against the full stack
make lint                # ruff (backend) + biome (frontend)
```

Run a single backend test directly:

```bash
cd backend && uv run pytest tests/api/routes/test_login.py -k test_access_token -v
```

## Demo / Seed Data

`make seed` creates a set of demo accounts covering different personas (all use the same password unless noted):

| Account | Email | Scenario |
|---|---|---|
| Solar seller | `demo-solar@example.com` | Surplus (+11.5 kWh), active 5.0 kWh listing |
| Buyer | `demo-buyer@example.com` | Deficit, pending Energy Bank request |
| Battery | `demo-battery@example.com` | Battery storage card, active battery listing |
| Commercial seller | `demo-commercial@example.com` | Larger surplus (31.0 kWh), active 10.0 kWh listing |
| Industrial (buyer) | `demo-industrial@example.com` | Large deficit (58.0 kWh) |
| Energy Bank reviewer | `ngo@example.com` | Review queue — approve/reject requests |
| Superuser/admin | `admin@example.com` | Admin/user management, also has reviewer access |

(Password for the demo personas is `demopassword123`; the superuser password is whatever `FIRST_SUPERUSER_PASSWORD` is set to in `.env`.)

## Project Status

This is a **hackathon prototype**, not a production energy platform. In particular:

- Energy trades are notional/credit-based — no real electricity, meters, or grid infrastructure are involved.
- No real payments or settlement occur.
- Battery sharing is a bookkeeping abstraction; no real battery hardware is controlled.
- Energy data is fully simulated (mock provider) — no live smart-meter or utility data source is used.
- Community Priority is a simple, transparent rule set for demo purposes — not a validated equity model.

## Future Work

- A real smart-meter/utility provider integration (energy data is currently fully simulated)
- Integration with an actual energy retailer or market for genuine settlement
- Real payment processing
- A more rigorously validated equity/priority model, ideally developed with community and council input
- Real battery/grid control, if paired with actual hardware

## License

MIT — see [LICENSE](./LICENSE). EnerGong started from the [Full Stack FastAPI Template](https://github.com/fastapi/full-stack-fastapi-template), whose original MIT license is preserved.
