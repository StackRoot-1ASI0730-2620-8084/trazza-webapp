# Trazza Web Application (`trazza-web`)

## Overview
Trazza is a logistics web platform that connects **carriers** who drive back empty after a delivery with **merchants** (small businesses and entrepreneurs) who need to ship goods inside Metropolitan Lima. Carriers publish their *return routes* with the free capacity they have left; merchants publish *freight requests*; Trazza suggests compatible loads, lets both parties negotiate the rate, tracks the shipment until delivery and builds the reputation of both sides.

The front-end is a Vue 3 + Vite application organized with Domain-Driven Design (DDD). Every bounded context of the Trazza domain model is a top-level folder, and every bounded context is split into the `domain`, `application`, `infrastructure` and `presentation` layers.

## Goals
- Implement the Trazza bounded contexts defined in the project report with an explicit DDD layered architecture.
- Keep business rules inside aggregates, entities, value objects and domain services, never inside views.
- Keep domain objects pure: immutable value objects that validate themselves, entities with private state (`_` prefix) and intention-revealing methods.
- Map every API payload into domain objects through assemblers (Data Mapper pattern).
- Provide a fully navigable product (Carrier and Merchant accounts) in English (`en-US`, default) and Latin American Spanish (`es-419`), backed by the Trazza Platform RESTful API.

## Tech Stack
- Vue 3 (Composition API, `<script setup>`)
- Vite
- Vue native reactivity (`reactive`, `computed`) for application stores
- Vue Router
- Vue I18n
- PrimeVue (Material Design preset with the Trazza colors) + PrimeFlex + PrimeIcons
- Axios (JWT and `Accept-Language` interceptors)
- Leaflet with OpenStreetMap tiles, Nominatim geocoding and OSRM routing

## Bounded Contexts

| Bounded Context | Folder | Type | Domain model |
|:--|:--|:--|:--|
| IAM & Profiles | `src/iam` | Generic | `User`, `Vehicle`, `Driver`, `SavedAddress` + value objects `Dni`, `Ruc`, `Email`, `Phone`, `LicensePlate`, `UserRole` |
| Matchmaking & Routing | `src/matchmaking` | **Core** | `ReturnRoute`, `ShipmentRequest`, `MatchProposal`, `Message`, `Place` |
| Service Execution & Monitoring | `src/execution` | Supporting | `Trip`, `TrackingPoint`, `DeviationAlert`, `Incident`, `IotDevice` |
| Payment & Billing | `src/billing` | Generic | `Plan`, `Subscription`, `FreightSettlement`, `CancellationCompensation` |
| Loyalty & Reputation | `src/reputation` | Supporting | `Rating`, `LoyaltyEntry`, `LoyaltyAccount` |
| Shared Kernel | `src/shared` | Shared | `Money`, `GeoLocation`, `BaseApi`, `BaseEndpoint`, geocoding and routing adapters |

- **IAM & Profiles**: sign-up (carrier with DNI, merchant with RUC), sign-in with JWT and refresh token, simulated identity verification, vehicles, drivers and saved addresses.
- **Matchmaking & Routing**: carriers publish return routes, merchants publish shipment requests; the platform suggests compatible pairs by corridor and distance, and both parties negotiate the rate and chat inside a match proposal.
- **Service Execution & Monitoring**: trips created from accepted proposals, GPS tracking points (phone or simulated IoT device), deviation alerts, incidents with evidence links and the GPS simulator.
- **Payment & Billing**: monitoring plans and subscriptions (simulated payment), freight settlements marked as paid by the merchant and confirmed by the carrier, and compensations for cancellations on route. Trazza does not take a commission on freight rates.
- **Loyalty & Reputation**: mutual ratings after a confirmed trip and a loyalty points ledger.

## Project Structure (DDD-Oriented)
```text
src/
  iam/                          # IAM & Profiles bounded context
    domain/model/               # User, Vehicle, Driver, SavedAddress + value objects
    domain/commands/            # SignInCommand, SignUpCommand
    application/                # iam.store.js, fleet.store.js (reactive stores)
    infrastructure/             # IamApi, assembler, session storage, interceptor, guard
    presentation/               # Views, components and iam-routes.js

  matchmaking/                  # Matchmaking & Routing bounded context (core)
    domain/model/               # ReturnRoute, ShipmentRequest, MatchProposal, Message, Place
    domain/commands/            # Matchmaking commands
    application/                # matchmaking.store.js
    infrastructure/             # MatchmakingApi and assembler
    presentation/               # Views, components and matchmaking-routes.js

  execution/                    # Service Execution & Monitoring bounded context
    domain/model/               # Trip, TrackingPoint, DeviationAlert, Incident, IotDevice
    application/                # execution.store.js
    infrastructure/             # ExecutionApi
    presentation/               # Views, components and execution-routes.js

  billing/                      # Payment & Billing bounded context
    domain/model/               # Plan, Subscription, FreightSettlement, CancellationCompensation
    application/                # billing.store.js
    infrastructure/             # BillingApi
    presentation/               # Views, components and billing-routes.js

  reputation/                   # Loyalty & Reputation bounded context
    domain/model/               # Rating, LoyaltyEntry, LoyaltyAccount
    application/                # reputation.store.js
    infrastructure/             # ReputationApi and assembler
    presentation/               # Views, components and reputation-routes.js

  shared/                       # Shared kernel and cross-context concerns
    domain/model/               # Money, GeoLocation
    application/                # notification.store.js
    infrastructure/             # BaseApi, BaseEndpoint, Nominatim geocoding, OSRM routing
    presentation/               # Layout, side menu, top bar, footer, maps, dashboard, formatters, composables

  locales/                      # en-US.json, es-419.json
  router.js                     # Route composition and global guard
  i18n.js                       # Vue I18n configuration
  main.js                       # Application bootstrap and PrimeVue registration
```

## Layer Responsibilities

### Domain Layer
- Plain JavaScript classes, framework-agnostic (no Vue, no HTTP).
- Value objects are immutable (`Object.freeze(this)`) and validate every business rule in their constructors.
- Entities and aggregates keep their state in `_`-prefixed members exposed through getters, and change it only through methods that enforce the invariants. The native `#` private syntax is not used because it breaks Vue 3 reactive proxies.
- Domain errors are thrown as `Error` objects whose message is an i18n key (for example `validation.plate-already-registered`), so the presentation layer can translate them.

### Application Layer
- One store per bounded context built with Vue native reactivity (`reactive({})` for state and `computed` for derived data).
- Stores orchestrate use cases: they build domain objects, call infrastructure gateways, map responses through assemblers and keep the UI-facing state.
- Cross-context rules (for example, creating a trip when a proposal is accepted) are enforced by the Trazza Platform API; the stores refresh the affected contexts.

### Infrastructure Layer
- API gateways extend `BaseApi` and use `BaseEndpoint` for REST operations.
- Assemblers convert resources into domain entities (`toEntityFromResource`, `toEntitiesFromResponse`) and back (`toResourceFromEntity`).
- Adapters for external services (Nominatim geocoding and OSRM routing), the IAM interceptor and the authentication guard.

### Presentation Layer
- Views and components built with PrimeVue components (registered with the `pv-` prefix) and PrimeFlex utilities.
- Views call store actions and render store state; they never call HTTP clients directly.

## Running the Project

### Prerequisites
- Node.js + npm installed (use versions compatible with Vite 8).

### 1) Install dependencies
```bash
npm install
```

### 2) Start the Trazza Platform API
Run the RESTful API from the `trazza-platform` repository (`dotnet run --project Trazza.Platform`). The development environment expects it at:
- `http://localhost:5222/api/v1`

### 3) Start the Vue app
In a separate terminal, from the project root:
```bash
npm run dev
```

### 4) Build for production
```bash
npm run build
```

### 5) Preview the production build
```bash
npm run preview
```

## Environment Variables
Environment files included:
- `.env.development`
- `.env.production`

Main variables:
- `VITE_TRAZZA_PLATFORM_API_URL`
- `VITE_AUTHENTICATION_ENDPOINT_PATH`
- `VITE_USERS_ENDPOINT_PATH`
- `VITE_VEHICLES_ENDPOINT_PATH`
- `VITE_DRIVERS_ENDPOINT_PATH`
- `VITE_SAVED_ADDRESSES_ENDPOINT_PATH`
- `VITE_RETURN_ROUTES_ENDPOINT_PATH`
- `VITE_SHIPMENT_REQUESTS_ENDPOINT_PATH`
- `VITE_MATCH_PROPOSALS_ENDPOINT_PATH`
- `VITE_TRIPS_ENDPOINT_PATH`
- `VITE_IOT_DEVICES_ENDPOINT_PATH`
- `VITE_PLANS_ENDPOINT_PATH`
- `VITE_SUBSCRIPTIONS_ENDPOINT_PATH`
- `VITE_FREIGHT_SETTLEMENTS_ENDPOINT_PATH`
- `VITE_CANCELLATION_COMPENSATIONS_ENDPOINT_PATH`
- `VITE_RATINGS_ENDPOINT_PATH`
- `VITE_LOYALTY_ENDPOINT_PATH`
- `VITE_LANDING_PAGE_URL` (Terms & Conditions and Privacy Policy links in the footer)
- `VITE_PRIME_UI_LICENSE_KEY`

Tip: if your API is running on a different port, update `VITE_TRAZZA_PLATFORM_API_URL` in `.env.development`.

## Routing Notes
- Public routes: `/iam/sign-in`, `/iam/sign-up`. Every other route requires a session.
- Route metadata declares the allowed roles (`meta.roles`); the `authenticationGuard` redirects users to the dashboard when their role is not allowed.
- Carrier routes: `/matchmaking/return-routes`, `/matchmaking/open-shipments`, `/iam/vehicles`, `/iam/drivers`, `/billing/plans`, `/billing/subscriptions`, `/execution/iot-devices`, `/execution/gps-simulator`.
- Merchant routes: `/matchmaking/shipment-requests`.
- Shared routes: `/dashboard`, `/matchmaking/proposals`, `/execution/trips`, `/billing/settlements`, `/reputation/ratings`, `/reputation/points`, `/iam/profile`, `/iam/saved-addresses`.
- The global `beforeEach` sets the translated document title from route metadata.
- Every page shows a footer with links to the Terms & Conditions and the Privacy Policy published on the Landing Page.

## API and Data Notes
- All data comes from the Trazza Platform RESTful API (`/api/v1`); authentication uses JWT access tokens with a rotating refresh token.
- Every request sends `Accept-Language` with the active locale (`en-US` or `es-419`) so the API answers in the same language.
- Maps use Leaflet with OpenStreetMap tiles; addresses are searched with Nominatim and routes are drawn with OSRM.

## Documentation
- Domain and architecture references:
  - `docs/class-diagram.puml`
  - `docs/user-stories.md`
  - `docs/adrs.md`
- Project history and release notes:
  - `CHANGELOG.md`

## Recommended Development Practices
- Keep each feature inside its bounded context first; move to `shared` only when it is truly cross-context.
- Preserve layer boundaries (presentation does not call raw HTTP clients; domain does not import Vue).
- Validate business rules in value object constructors and aggregate methods, not in views.
- Use explicit domain language in naming and documentation.
- Add or update docs when introducing new aggregates, value objects, commands or use cases.

## License
See `LICENSE.md`.
