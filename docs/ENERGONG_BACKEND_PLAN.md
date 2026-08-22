# EnerGong Backend Plan

Status: planning only — no EnerGong functionality implemented yet. This document is the
result of a full architecture audit of the existing FastSkeleton fork and defines how
EnerGong features will be grafted onto it without introducing a parallel architecture.

---

## 1. Existing Architecture

### Backend (FastAPI + SQLModel + Alembic + PostgreSQL, `uv`-managed)

```
backend/app/
  main.py                 FastAPI() app, CORS, mounts api_router at settings.API_V1_STR
  api/
    main.py                aggregates routers into api_router (login, users, utils;
                            private only when ENVIRONMENT == "local")
    deps.py                get_db -> SessionDep, OAuth2 bearer -> TokenDep,
                            get_current_user -> CurrentUser,
                            get_current_active_superuser
    routes/
      login.py              /login/access-token, /login/test-token,
                             /password-recovery, /reset-password
      users.py               /users CRUD, /users/me, /users/signup
      utils.py                health-check / misc
      private.py               dev-only test endpoint (ENVIRONMENT=="local" only)
  models.py                All SQLModel schemas in one file. Pattern per entity:
                            XBase (shared fields) -> XCreate / XUpdate / XPublic
                            (API schemas) + X(XBase, table=True) (DB table).
                            Currently only User + Token/Message/NewPassword exist.
  crud.py                  Flat function-based data access: create_user, update_user,
                            get_user_by_email, authenticate(...) (with timing-safe
                            DUMMY_HASH comparison for non-existent users)
  core/
    config.py               pydantic-settings Settings, reads root ../.env,
                            computed fields (SQLALCHEMY_DATABASE_URI, all_cors_origins,
                            emails_enabled), _enforce_non_default_secrets validator
    db.py                    engine + init_db() (creates FIRST_SUPERUSER if missing;
                            tables come from Alembic, not create_all)
    security.py              JWT (PyJWT, HS256) + pwdlib password hashing
                            (Argon2 primary, bcrypt fallback for legacy hashes)
  utils.py                 Email templating/sending, password-reset token helpers
  alembic/                 env.py auto-imports app.models for autogenerate;
                            versions/b734b6d7be3d_test.py is the only migration
                            (creates the `user` table) — this is the current head
  backend_pre_start.py / tests_pre_start.py / initial_data.py
                            DB-readiness wait + first-superuser seeding, invoked by
                            scripts/prestart.sh and scripts/tests-start.sh
```

No `app/services/` layer exists yet. No repository abstraction beyond `crud.py`. No
role system beyond a single `User.is_superuser: bool`.

### Frontend (React 19 + TanStack Router/Query + shadcn/ui + generated OpenAPI client)

```
frontend/
  openapi-ts.config.ts     @hey-api/openapi-ts config: input ./openapi.json,
                            output ./src/client, legacy/axios plugin,
                            SDK classes named "{Tag}Service", methods stripped of
                            the tag prefix (e.g. UsersService.readUserMe)
  src/
    client/                 AUTO-GENERATED, never hand-edited:
                            core/ (OpenAPI.ts holds BASE + TOKEN getter, request.ts,
                            ApiError.ts, CancelablePromise.ts), sdk.gen.ts (service
                            classes), types.gen.ts, schemas.gen.ts
    main.tsx                 sets OpenAPI.BASE = VITE_API_URL and
                            OpenAPI.TOKEN = () => localStorage.getItem("access_token");
                            global QueryCache/MutationCache onError clears the token
                            and hard-redirects to /login on 401/403
    hooks/useAuth.ts          isLoggedIn(), useQuery(["currentUser"], UsersService.
                            readUserMe, { enabled: isLoggedIn() }), loginMutation,
                            signUpMutation, logout — the one hook every page uses
                            to read the current user
    routes/_layout.tsx        route-protection choke point: beforeLoad redirects to
                            /login if !isLoggedIn(); wraps all authenticated pages
                            in the sidebar layout
    routes/_layout/dashboard.tsx
                            Minimal today — just greets `currentUser` from useAuth().
                            No API calls of its own yet beyond what useAuth already
                            triggers (readUserMe).
    routes/_layout/admin.tsx
                            Reference pattern for role-gated pages + data tables:
                            beforeLoad calls UsersService.readUserMe() directly and
                            redirects to /dashboard if !user.is_superuser;
                            page body = useSuspenseQuery(UsersService.readUsers) fed
                            into components/Common/DataTable with column defs from
                            components/Admin/columns.tsx, Suspense fallback =
                            components/Pending/PendingUsers
    components/Admin/AddUser.tsx
                            Reference pattern for mutations: react-hook-form + zod
                            resolver, useMutation(UsersService.createUser), toast via
                            useCustomToast, queryClient.invalidateQueries(["users"])
                            on settle, shadcn Dialog/Form/Checkbox/LoadingButton
    utils.ts                  handleError(ApiError) -> toast message extraction,
                            getInitials()
```

### Development commands (exact)

```bash
make dev                 # docker compose watch — full stack, hot reload
make dev-backend         # cd backend && uv run fastapi run --reload app/main.py
make dev-frontend        # cd frontend && bun run dev

make test                # == make test-backend
make test-backend        # docker compose up -d db mailcatcher; sleep 3;
                          # cd backend && uv run bash scripts/prestart.sh
                          # cd backend && uv run bash scripts/tests-start.sh
                          # docker compose down -v --remove-orphans
                          # (tests-start.sh -> tests_pre_start.py, then
                          #  scripts/test.sh -> coverage run -m pytest tests/)
make test-frontend       # docker compose build; down -v; run playwright service;
                          # bunx playwright test; down -v

# single backend test:
cd backend && uv run pytest tests/api/routes/test_login.py -k test_access_token -v
# against an already-running stack:
docker compose exec backend bash scripts/tests-start.sh -x

make lint                # lint-backend + lint-frontend
make lint-backend        # ruff check . && ruff format --check .
make lint-fix-backend    # ruff check --fix . && ruff format .
make lint-frontend       # cd frontend && bun run lint (biome check --write --unsafe)

make migrate             # cd backend && uv run alembic upgrade head
make migration            # prompts for name, uv run alembic revision --autogenerate -m "..."
make reset-db             # down -v; up -d db; sleep 5; prestart.sh
make seed                 # cd backend && uv run python app/initial_data.py
make generate-client      # bash scripts/generate-client.sh (regenerates frontend
                          # client from backend OpenAPI schema; also runs
                          # automatically via pre-commit when backend files change)
```

### Docker Compose services

- `compose.yml` (base): `db`, `adminer`, `prestart` (runs prestart.sh once), `backend`,
  `frontend`. External `traefik-public` network required (`docker network create
  traefik-public` if missing).
- `compose.override.yml` (dev): adds `proxy` (local Traefik), `mailcatcher`,
  `playwright`; overrides `db`/`backend`/`frontend` with volume mounts + watch mode.
- `compose.traefik.yml`: standalone Traefik for subdomain-based local testing.

### Test fixtures / DB setup (`backend/tests/conftest.py`)

- `db` (session-scoped, autouse): opens a `Session(engine)` against the **real**
  Postgres configured in `.env` (not sqlite, not a transaction-rollback sandbox),
  calls `init_db()` (seeds FIRST_SUPERUSER), yields, then on teardown runs
  `delete(User)` and commits — i.e. cleanup is a blunt full-table delete, not
  per-test isolation. Any new domain tables added for EnerGong will need the same
  treatment (see §9).
- `client` (module-scoped): `TestClient(app)`.
- `superuser_token_headers` / `normal_user_token_headers`: real login round-trips
  against `/login/access-token` (`tests/utils/utils.py`,
  `tests/utils/user.py::authentication_token_from_email`), not mocked JWTs.
- `tests/utils/utils.py`: `random_email()`, `random_lower_string()`,
  `get_superuser_token_headers()`.
- `tests/utils/user.py`: `create_random_user(db)`, `user_authentication_headers()`,
  `authentication_token_from_email()` (gets-or-creates + resets password so the
  returned headers are always valid).

---

## 2. Components to Reuse As-Is

Backend:
- `SessionDep`, `CurrentUser`, `TokenDep` (`app/api/deps.py`) — every new route uses
  these unchanged.
- JWT issuing/verification (`app/core/security.py`, `app/core/config.py`
  `SECRET_KEY`/`ALGORITHM`/`ACCESS_TOKEN_EXPIRE_MINUTES`) — unchanged.
- `crud.authenticate` / login flow (`app/api/routes/login.py`) — unchanged.
- `Settings` (pydantic-settings, root `.env`) — extended, not replaced (§7).
- Alembic setup (`env.py` auto-import of `app.models`) — unchanged; only new
  migrations added.
- The `XBase -> XCreate/XUpdate/XPublic` + `X(table=True)` SQLModel pattern.
- The flat function-based CRUD pattern (`def create_x(*, session: Session, ...)`).
- `custom_generate_unique_id` naming (`{tag}-{operation}`) that drives the
  generated client's method names — new routers must set `tags=[...]` the same way
  so `make generate-client` produces `ListingsService`, `TradesService`, etc.
- pytest fixtures in `conftest.py` — extended with new fixtures, not replaced.

Frontend:
- `useAuth` / `isLoggedIn()` for auth state.
- `_layout.tsx` beforeLoad login gate — all new authenticated pages nest under
  `_layout/`.
- `_layout/admin.tsx`'s `beforeLoad` role-gate pattern — copied for the Energy Bank
  queue page, swapping `is_superuser` for the new role flag (§6).
- `components/Common/DataTable` + per-page `columns.tsx` for tabular views
  (listings marketplace, trade history, Energy Bank queue).
- `components/Pending/*` + `Suspense` pattern for loading states.
- `AddUser.tsx`'s mutation recipe (react-hook-form + zod + `useMutation` +
  `useCustomToast` + `queryClient.invalidateQueries`) for create-listing /
  create-request forms.
- Generated client via `make generate-client` — every new backend endpoint just
  needs a regeneration, no manual client code.

---

## 3. Exact Backend Files to Extend

| File | Change |
|---|---|
| `backend/app/models.py` | Add new enums + `XBase/XCreate/XUpdate/XPublic/X(table=True)` groups for `EnergyAccount`, `Listing`, `Trade`, `EnergyBankRequest`. Add `is_energy_bank: bool = False` to `UserBase`. |
| `backend/app/api/deps.py` | Add `get_current_energy_bank_reviewer` dependency (mirrors `get_current_active_superuser`), and an `EnergyProviderDep` for the provider abstraction (§10). |
| `backend/app/api/main.py` | Register new routers: `listings`, `trades`, `energy_bank`, `energy_accounts`, `pricing`. All included unconditionally (not gated behind `ENVIRONMENT=="local"` like `private`). |
| `backend/app/core/config.py` | Add pricing/network-fee settings and optional `ENERGY_PROVIDER` / `LOCALVOLTS_*` settings (§7, §10). |
| `.env.example` / `.env` | Add the new settings' keys with safe local defaults; Localvolts keys left blank. |
| `backend/tests/conftest.py` | Add `energy_bank_token_headers` fixture; extend the teardown `delete(...)` calls to cover new tables (or switch to `delete(Trade)`, `delete(Listing)`, `delete(EnergyBankRequest)`, `delete(EnergyAccount)`, `delete(User)` in FK-safe order). |
| `backend/tests/utils/user.py` | Add a helper to create/authenticate an Energy Bank reviewer user, mirroring `authentication_token_from_email`. |

## 4. Exact New Files Required

Backend, following the existing flat-`app/`-with-`api/routes` layout (no new nesting
beyond what already exists, so this stays consistent with — not parallel to — the
current structure):

```
backend/app/crud_listings.py            create_listing, get_listing, list_listings,
                                          cancel_listing
backend/app/crud_trades.py               create_trade (atomic partial/full purchase),
                                          list_trades_for_user
backend/app/crud_energy_bank.py          create_request, list_requests (queue),
                                          approve_request, reject_request
backend/app/crud_energy_accounts.py      get_or_create_account, sync_from_provider,
                                          reserve_battery_energy, release_battery_energy

backend/app/services/__init__.py
backend/app/services/pricing.py          reference price / band / network fee —
                                          the single centralized pricing service
backend/app/services/energy_provider/__init__.py   get_energy_provider() factory
backend/app/services/energy_provider/base.py        EnergyProvider Protocol
backend/app/services/energy_provider/mock_provider.py     MockEnergyProvider (default)
backend/app/services/energy_provider/localvolts_provider.py  LocalvoltsProvider
backend/app/services/energy_provider/localvolts_schemas.py   raw response parsing,
                                          isolated from the rest of the app
backend/app/services/energy_provider/exceptions.py  ProviderUnavailable,
                                          ProviderAuthError, ProviderTimeout,
                                          ProviderMalformedResponse

backend/app/api/routes/listings.py
backend/app/api/routes/trades.py
backend/app/api/routes/energy_bank.py
backend/app/api/routes/energy_accounts.py
backend/app/api/routes/pricing.py

backend/app/alembic/versions/<hash>_add_energong_domain.py   generated via
                                          `make migration`, reviewed by hand
```

Tests (mirroring `backend/tests/{api/routes,crud}/` layout):

```
backend/tests/api/routes/test_listings.py
backend/tests/api/routes/test_trades.py
backend/tests/api/routes/test_energy_bank.py
backend/tests/api/routes/test_pricing.py
backend/tests/api/routes/test_energy_accounts.py
backend/tests/crud/test_listings.py
backend/tests/crud/test_trades.py
backend/tests/crud/test_energy_bank.py
backend/tests/services/__init__.py
backend/tests/services/test_pricing.py
backend/tests/services/test_energy_provider_mock.py
backend/tests/services/test_energy_provider_localvolts.py
backend/tests/utils/listing.py           create_random_listing(db, seller) helper
```

Frontend (only scaffolding to note now — not built yet):

```
frontend/src/routes/_layout/marketplace.tsx
frontend/src/routes/_layout/energy-bank.tsx     (role-gated like admin.tsx)
frontend/src/components/Marketplace/*            listing table/columns, CreateListing
frontend/src/components/EnergyBank/*             queue table/columns, RequestSupport
```
Client types/services for these come free from `make generate-client` once the
backend routes exist — no manual frontend API code needed.

---

## 5. Existing Authentication Mechanism to Reuse

Nothing new is introduced. Every EnerGong endpoint depends on the existing chain:

`OAuth2PasswordBearer` (`reusable_oauth2`) → `TokenDep` → `get_current_user`
(`app/api/deps.py`) decodes the JWT with the existing `SECRET_KEY`/`HS256`, loads the
`User` row, checks `is_active` → `CurrentUser`.

Ownership checks (e.g. "only the requester can view their own Energy Bank request",
"only the seller can cancel their own listing") follow the same inline pattern
already used in `users.py::read_user_by_id` (`if resource.owner_id != current_user.id
and not current_user.is_superuser: raise HTTPException(403, ...)`).

No second auth system, no separate API-key scheme, no session cookies.

---

## 6. Existing Admin Mechanism to Reuse for Energy Bank

Current mechanism is a single boolean, `User.is_superuser`, checked by
`get_current_active_superuser` in `deps.py` and enforced backend-side via
`Depends(...)` on routes, frontend-side via `_layout/admin.tsx`'s `beforeLoad`.

This cannot represent "NGO reviewer, not necessarily a superuser" — so it is
**extended additively**, following the exact same shape rather than replacing it:

- `UserBase.is_energy_bank: bool = False` — same pattern as `is_superuser`,
  same migration style (one boolean column, server default `false`, fully backward
  compatible with existing rows).
- `app/api/deps.py`:
  ```python
  def get_current_energy_bank_reviewer(current_user: CurrentUser) -> User:
      if not (current_user.is_energy_bank or current_user.is_superuser):
          raise HTTPException(status_code=403, detail="Energy Bank access required")
      return current_user
  ```
  (superusers implicitly allowed through, matching how superusers already bypass
  ownership checks elsewhere in `users.py`).
- Superusers can grant the flag through the **existing** `PATCH /users/{user_id}`
  endpoint (already accepts arbitrary `UserUpdate` fields) and the **existing**
  Admin UI — `AddUser.tsx`'s `is_superuser` checkbox pattern gets a sibling
  `is_energy_bank` checkbox; `EditUser` (if present) gets the same. No new
  admin/user-management endpoints needed.
- Frontend route gate for the queue page copies `_layout/admin.tsx` verbatim,
  substituting the `beforeLoad` condition:
  `if (!user.is_energy_bank && !user.is_superuser) throw redirect({ to: "/dashboard" })`.

This is a pure extension of the existing role boolean — no RBAC table, no
parallel permission system, matching the hackathon scope and the instruction to
avoid a second auth system.

---

## 7. Database Changes

One new Alembic revision, generated with `make migration` after the model changes
below land in `app/models.py`, `down_revision` pointing at the current head
`b734b6d7be3d`.

**`user` table** (alter):
- `+ is_energy_bank BOOLEAN NOT NULL DEFAULT false`

**New `energyaccount` table** (1:1 with `user`, provider-derived state):
- `id UUID PK`
- `user_id UUID UNIQUE FK -> user.id`
- `peer_type ENUM(RESIDENTIAL, COMMERCIAL, INDUSTRIAL, BATTERY)`
- `solar_surplus_kwh NUMERIC` — current exportable surplus (SOLAR source)
- `battery_stored_kwh NUMERIC` — currently available stored energy (BATTERY source),
  decremented on reservation, restored on cancellation, permanently consumed on trade
- `battery_capacity_kwh NUMERIC | NULL` — informational only, not enforced/controlled
- `last_synced_at TIMESTAMPTZ | NULL`
- `updated_at TIMESTAMPTZ`

**New `listing` table**:
- `id UUID PK`
- `seller_id UUID FK -> user.id`
- `peer_type ENUM(RESIDENTIAL, COMMERCIAL, INDUSTRIAL, BATTERY)`
- `source_type ENUM(SOLAR, BATTERY)` — conceptual distinction the spec requires
- `postcode VARCHAR`
- `energy_amount_kwh NUMERIC` — original listed amount
- `remaining_energy_kwh NUMERIC` — decremented on each trade
- `price_per_kwh NUMERIC` — validated against the pricing service band at creation
- `status ENUM(ACTIVE, PARTIALLY_FILLED, SOLD, CANCELLED)`
- `created_at TIMESTAMPTZ`

**New `trade` table** (immutable ledger row per purchase — notional/credit-based,
no physical settlement):
- `id UUID PK`
- `listing_id UUID FK -> listing.id`
- `buyer_id UUID FK -> user.id`
- `seller_id UUID FK -> user.id` (denormalized for query convenience)
- `energy_amount_kwh NUMERIC`
- `price_per_kwh NUMERIC` (copied from listing at trade time, immutable record)
- `network_fee NUMERIC`
- `total_price NUMERIC`
- `created_at TIMESTAMPTZ`

**New `energybankrequest` table**:
- `id UUID PK`
- `requester_id UUID FK -> user.id`
- `amount_kwh NUMERIC`
- `purpose VARCHAR`
- `urgency ENUM(LOW, MEDIUM, HIGH)`
- `status ENUM(PENDING, APPROVED, REJECTED)`
- `reviewed_by UUID | NULL FK -> user.id`
- `reviewed_at TIMESTAMPTZ | NULL`
- `created_at TIMESTAMPTZ`

All new FKs `ON DELETE` behavior should match existing conventions (none currently
defined for `user` FKs elsewhere in the codebase — default RESTRICT is fine for a
prototype since users aren't hard-deleted in normal flows other than self-delete,
which will need a check: block self-delete while the user has open listings/pending
requests, or cascade — **flag for explicit decision before writing the migration**,
not decided by this plan.

---

## 8. EnerGong Endpoints

All under `/api/v1`, all requiring `CurrentUser` unless noted.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/pricing/config` | any user | reference price, min/max band, network fee — frontend renders bounds without duplicating pricing logic |
| GET | `/energy-accounts/me` | any user | current provider-derived generation/usage/surplus/battery state (dashboard data) |
| POST | `/energy-accounts/me/sync` | any user | force a re-pull from the configured `EnergyProvider` |
| POST | `/listings/` | any user | create a peer listing (amount, price, peer_type, postcode, source_type); validates price band + available energy via pricing/energy-account services |
| GET | `/listings/` | any user | browse marketplace; filter by postcode, peer_type, source_type, status |
| GET | `/listings/{id}` | any user | listing detail |
| DELETE | `/listings/{id}` | owner or superuser | cancel own listing (only if ACTIVE/PARTIALLY_FILLED); restores reserved battery energy |
| POST | `/trades/` | any user (buyer) | buy against a listing — partial or full amount; atomic decrement of `remaining_energy_kwh`, listing status transition, `Trade` row creation |
| GET | `/trades/me` | any user | own trade history (as buyer or seller) |
| GET | `/trades/{id}` | buyer, seller, or superuser | trade detail |
| POST | `/energy-bank/requests` | any user | request Energy Bank support (amount, purpose, urgency) |
| GET | `/energy-bank/requests/me` | any user | own requests |
| GET | `/energy-bank/requests` | Energy Bank reviewer | pending/all queue |
| POST | `/energy-bank/requests/{id}/approve` | Energy Bank reviewer | PENDING → APPROVED only |
| POST | `/energy-bank/requests/{id}/reject` | Energy Bank reviewer | PENDING → REJECTED only |

`make generate-client` picked up automatically for all of the above once implemented.

---

## 9. Test Strategy

Follow the existing structure exactly: `backend/tests/api/routes/*` for HTTP-level
behavior (using `client` + token-header fixtures), `backend/tests/crud/*` for
data-layer invariants, new `backend/tests/services/*` for pricing and provider unit
tests. Reuse `db`/`client`/`superuser_token_headers`/`normal_user_token_headers`;
add `energy_bank_token_headers`.

Because `conftest.py`'s `db` fixture runs against a real Postgres instance (not
sqlite/rollback-per-test), new tables must be included in the session teardown's
delete statements in FK-safe order (`trade`, `listing`, `energybankrequest`,
`energyaccount`, then `user`) to avoid cross-test pollution and FK violations.

Coverage required per domain (mirrors the product spec directly):

**Marketplace / listings & trades** (`test_listings.py`, `test_trades.py`,
`crud/test_listings.py`, `crud/test_trades.py`):
- happy path: create listing → browse → full purchase → listing SOLD
- invalid input: negative/zero amount, missing postcode, invalid peer_type
- price outside ±20% band rejected (delegates to `services/pricing.py` — tested
  once there, asserted end-to-end here)
- resource not found: buy against nonexistent/deleted listing
- authorization/ownership: only the owner (or superuser) can cancel a listing;
  buyer cannot buy their own listing (decide + test whichever policy is chosen)
- invalid state transition: buying a CANCELLED/SOLD listing rejected
- insufficient energy: purchase amount > `remaining_energy_kwh` rejected
- partial purchase: listing moves ACTIVE → PARTIALLY_FILLED, `remaining_energy_kwh`
  decremented correctly
- full purchase: listing moves to SOLD
- sold-out listing: further purchase attempts rejected (404/409/400 — pick one and
  be consistent)
- simultaneous purchase consistency: two concurrent trades against a listing with
  only enough remaining energy for one must not both succeed (test via a DB-level
  row lock / `SELECT ... FOR UPDATE` or a re-check-after-commit pattern in
  `crud_trades.create_trade`; test asserts the losing request gets a clean 4xx, not
  a negative `remaining_energy_kwh`)
- rollback: forcing a failure mid-trade (e.g. price recompute mismatch) leaves
  `remaining_energy_kwh` and `Trade` row count unchanged

**Battery** (folded into the same listing/trade tests plus
`crud/test_energy_accounts.py`):
- cannot list more battery energy than `EnergyAccount.battery_stored_kwh`
- `battery_stored_kwh` decreases (reserved) when a battery listing is created, and
  is *not* double-counted if a second listing is attempted for the same energy
- battery listing transitions to SOLD at `remaining_energy_kwh == 0`
- cancelling a battery listing restores the reserved amount to
  `battery_stored_kwh`
- no code path can drive `battery_stored_kwh` negative (test both the
  listing-creation guard and a forced-race scenario)

**Localvolts** (`tests/services/test_energy_provider_localvolts.py`, HTTP mocked via
`httpx.MockTransport` — no new test dependency needed, no real credentials, nothing
to mock over the network):
- success: well-formed response parsed into the internal `EnergyProvider` return
  shape
- auth failure (401/403 from Localvolts) → `ProviderAuthError`, mapped to a 502/503
  at the route boundary, never surfaces the upstream credential/error body verbatim
- timeout → `ProviderTimeout`, same boundary handling
- malformed response (bad JSON / missing fields) → `ProviderMalformedResponse`
- provider unavailable (`ENERGY_PROVIDER` unset/misconfigured, or Localvolts down)
  → core marketplace endpoints must still function using `MockEnergyProvider`
  fallback or return a clear degraded-state response, per "core functionality MUST
  work without Localvolts"

**Energy Bank** (`test_energy_bank.py`, `crud/test_energy_bank.py`):
- happy path: request → appears in reviewer queue → approve
- reject path: request → reject
- pending queue only shows PENDING requests (or filterable)
- invalid transitions: approving/rejecting an already-APPROVED/REJECTED request
  rejected
- authorization: non-reviewer gets 403 on queue/approve/reject; requester can see
  only their own requests via `/requests/me`; reviewer sees all via `/requests`

**Pricing service** (`test_pricing.py`):
- price exactly at band edges ($0.08, $0.12) accepted
- price just outside band edges rejected
- network fee applied consistently and only once per trade
- single source of truth: assert no other module hardcodes the reference price or
  band (a grep-based test or code-review checklist item, not strictly a pytest case)

Run after every implementation step (matches CLAUDE.md and the project's stated
workflow):
```bash
cd backend && uv run pytest tests/<new-file> -v      # tightly scoped
make test-backend                                     # full backend suite via Docker
make lint-backend                                      # ruff check/format
```
`make test-frontend` (Playwright) only once frontend marketplace/Energy Bank pages
exist — out of scope for this backend-only plan.

---

## 10. Localvolts Integration Boundary

- **Abstraction**: `app/services/energy_provider/base.py` defines an `EnergyProvider`
  Protocol (e.g. `get_generation(account) -> float`, `get_usage(account) -> float`,
  `get_battery_state(account) -> BatteryState`). Both `MockEnergyProvider` and
  `LocalvoltsProvider` implement it identically.
- **Selection**: `app/services/energy_provider/__init__.py::get_energy_provider()`
  reads `settings.ENERGY_PROVIDER` (`"mock" | "localvolts"`, default `"mock"`) and
  returns the concrete implementation. Exposed to routes as a FastAPI dependency
  (`EnergyProviderDep = Annotated[EnergyProvider, Depends(get_energy_provider)]` in
  `deps.py`), so tests can override it the same way `TestClient` already implicitly
  exercises `SessionDep` — via `app.dependency_overrides[get_energy_provider] =
  lambda: MockEnergyProvider()`.
- **Isolation**: all Localvolts-specific HTTP calls, auth headers, and 2024
  API-guide-specific response parsing live only in `localvolts_provider.py` +
  `localvolts_schemas.py`. Nothing outside that pair imports `httpx` for provider
  calls or knows Localvolts' response shape. Routes, CRUD, and the pricing service
  only ever see the `EnergyProvider` Protocol's return types.
- **Config**: new optional settings in `app/core/config.py` —
  `ENERGY_PROVIDER: Literal["mock", "localvolts"] = "mock"`,
  `LOCALVOLTS_API_BASE_URL: str | None = None`,
  `LOCALVOLTS_API_KEY: SecretStr | None = None` (via `pydantic.SecretStr` so it never
  appears in `repr()`/logs), `LOCALVOLTS_TIMEOUT_SECONDS: float = 5.0`. All optional;
  nothing in `.env.example` requires real values, and CI/tests never set
  `ENERGY_PROVIDER=localvolts`.
- **Never**: credentials are never returned in any `*Public` schema, never logged
  (not even at DEBUG — use structured error types instead of logging raw responses),
  never committed (only referenced via env var names in `.env.example` with blank
  values), never required for `make test`/`make dev`.
- **Treat the uploaded API guide as a reference, not ground truth** — the
  `LocalvoltsProvider`'s parsing should fail loudly (`ProviderMalformedResponse`)
  rather than silently coerce on any field the guide describes that the live API
  doesn't actually return, since the guide is from 2024.

---

## 11. Battery-Sharing Design

No battery hardware, inverter, or state-of-charge control of any kind — this is
purely a ledger/marketplace concern, and it deliberately reuses the exact same
`Listing`/`Trade` models and endpoints as solar, distinguished only by data:

- `Listing.peer_type = BATTERY` and `Listing.source_type = BATTERY` mark a battery
  listing; everything else (creation validation shape, browsing, purchase flow,
  status machine) is identical to a solar listing. **No separate battery router or
  battery-specific trade endpoint.**
- The only battery-specific business rule lives in `crud_energy_accounts.py` /
  `crud_listings.py`: at listing-creation time, if `source_type == BATTERY`, the
  requested `energy_amount_kwh` is checked against and **immediately reserved
  against** `EnergyAccount.battery_stored_kwh` (decremented right away, not just at
  trade time) — this is what prevents a user from creating two overlapping listings
  that together exceed their real stored energy.
- Cancelling a battery listing (`DELETE /listings/{id}` while ACTIVE or
  PARTIALLY_FILLED) restores the still-unsold remaining amount back to
  `battery_stored_kwh`.
- A successful trade against a battery listing does **not** further touch
  `battery_stored_kwh` (it was already reserved at listing time) — it only
  decrements `Listing.remaining_energy_kwh`, exactly like a solar trade.
- `Listing.status` becomes `SOLD` when `remaining_energy_kwh` reaches `0`, same
  status machine as solar (`ACTIVE → PARTIALLY_FILLED → SOLD`, or `→ CANCELLED`).
- Invariant enforced everywhere `battery_stored_kwh` is mutated: it can never go
  negative — enforced at the DB layer with a `CHECK (battery_stored_kwh >= 0)`
  constraint in the migration *and* at the application layer in
  `crud_energy_accounts.py`, so the constraint is a backstop against races, not the
  only guard (see the simultaneous-purchase test in §9).
- `EnergyAccount.battery_stored_kwh` itself is populated by whichever
  `EnergyProvider` is configured (mock returns a stable/seedable fake value for
  tests; Localvolts would map from its stored-energy field per the 2024 guide) —
  the marketplace/battery logic never depends on which provider supplied the number.
- Dashboard exposes `battery_stored_kwh` (and `battery_capacity_kwh` if available)
  via `GET /energy-accounts/me` for battery-peer users, alongside the existing
  generation/usage/surplus fields solar/grid users see — same endpoint, extra
  fields present only when `peer_type == BATTERY`.

---

## Summary of Constraints Honored

- No new auth system — extends `is_superuser`-style boolean, reuses JWT/OAuth2 flow.
- No new frontend architecture — new pages nest under existing `_layout`, reuse
  `DataTable`, `useAuth`, generated client, existing mutation/toast patterns.
- No physical energy control anywhere — every "battery"/"solar" concept is a ledger
  field, not hardware access.
- Localvolts fully optional and isolated; `MockEnergyProvider` is the default and
  the only provider required for `make dev`/`make test`.
- Single centralized pricing service; no endpoint hardcodes the price band or fee.
- Every new domain gets happy-path, invalid-input, boundary, not-found,
  authorization, invalid-transition, and rollback/failure test coverage before
  moving to the next implementation step, per the project's stated workflow.
