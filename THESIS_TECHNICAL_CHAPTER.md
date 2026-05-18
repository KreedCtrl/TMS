# Technical Chapter: Transportation Management System (TMS)

## Abstract

This document describes the technical architecture, design decisions, data model, and core business logic of a web-based Transportation Management System (TMS) developed as a full-stack application. The system supports freight order lifecycle management, master-data administration, fleet preassignment, operational dispatch with stop-level actual times, and financial rating. The presentation is structured for inclusion in a university computer science thesis and employs formal, technology-neutral terminology where appropriate.

---

## 1. System Architecture

### 1.1 Architectural Style

The application follows a **classic three-tier, client–server architecture** with a strict separation between presentation, application logic, and persistence:

| Tier | Responsibility | Implementation |
|------|----------------|----------------|
| Presentation | User interface, client-side validation, state management | Single-page application (SPA) built with React |
| Application / API | REST endpoints, business rules, data validation, ORM mapping | FastAPI service (Python) |
| Data | Relational storage and transactional integrity | SQLite database accessed via SQLAlchemy |

Communication between the presentation tier and the application tier occurs exclusively over **HTTP** using **RESTful** conventions. The frontend issues JSON-encoded requests (`Content-Type: application/json`) to resource-oriented URLs (e.g. `/orders/`, `/orders/{id}`). The backend responds with JSON documents validated against Pydantic schema models before serialization. Cross-origin access is enabled through **CORS middleware** on the API, allowing the Vite development server (typically `http://localhost:5173`) to invoke the API hosted on a separate origin (typically `http://127.0.0.1:8000`).

### 1.2 Deployment Topology

In the current implementation, both tiers run as independent processes on the same machine or network segment:

1. **Frontend process**: Vite bundles TypeScript/React sources; during development, `vite` serves the SPA with hot module replacement.
2. **Backend process**: Uvicorn serves the FastAPI application, which opens a SQLite file (`tms.db`) through SQLAlchemy’s connection pool.
3. **Configuration**: The API base URL is injected into the frontend via the environment variable `VITE_API_URL`, decoupling build artifacts from deployment targets.

This topology is characteristic of **loosely coupled micro-monoliths**: one deployable UI and one deployable API, without an intermediate message broker or shared in-process coupling.

### 1.3 Frontend Application Structure

The user interface is organized as a **multi-view SPA** controlled by a root `App` component and a sidebar navigator. Primary functional modules include:

- **Order Entry** — creation, search, update, and inspection of freight orders across tabbed domains (Stops, General, Operations, Rating, History).
- **Dispatch Board** — operational overview of orders and power units, assignment of loads to fleet, active dispatch console, and historical load review per truck.
- **Resources** — CRUD maintenance for master entities (customers, dispatchers, drivers, trucks, trailers, power units, locations, reference types).

Each module consumes a centralized **`api` service** (`frontend/src/services/api.ts`) that encapsulates `fetch` calls, error normalization, and HTTP method selection. Presentation components remain largely **presentational**; domain state for orders (header, stops, rating charges, general metadata) is lifted to page-level containers such as `OrderEntry.tsx`.

### 1.4 Backend Application Structure

The backend is structured as a **monolithic FastAPI application** (`backend/main.py`) with the following cross-cutting concerns:

- **Dependency injection** of database sessions via `get_db()` generator, ensuring one session per request and guaranteed closure in a `finally` block.
- **Schema layer** (`schemas.py`) defining request/response contracts with Pydantic, including camelCase aliases for JavaScript interoperability (`populate_by_name`, `AliasChoices`).
- **Persistence layer** (`models.py`) defining SQLAlchemy declarative models and relationship graphs.
- **Lightweight schema migration** (`_migrate_sqlite()`) for SQLite deployments that lack a full migration framework, adding columns idempotently at startup.

Business rules are implemented **server-side**; the frontend may enforce additional UX constraints (e.g. sequential stop actuals), but authoritative validation (minimum two stops, first stop PU, last stop DEL, actual-out-without-actual-in prohibition) resides in the API.

### 1.5 Request–Response Flow (Illustrative)

A typical order save operation proceeds as follows:

1. The user edits order header fields and stops in `OrderEntry`, then activates Save.
2. The client builds a composite JSON payload (order attributes + nested `stops` array + serialized `generalMeta` and `extraCharges`).
3. `api.updateOrder(id, payload)` sends `PUT /orders/{id}`.
4. FastAPI deserializes the body into `OrderCreate`, validates stops, applies `_apply_order_payload`, replaces child stops via `_replace_order_stops`, and commits the transaction.
5. The API returns the persisted `Order` including nested stops; the client reloads or transitions to VIEW mode.

This flow exemplifies **stateless REST**: the server does not hold session-specific UI state between requests beyond the database transaction scope.

---

## 2. Technology Stack Justification

The technology choices reflect a balance among **developer productivity**, **type safety**, **performance adequate for SME-scale logistics**, and **alignment with contemporary industry practice**.

### 2.1 React and TypeScript (Presentation Tier)

**React** was selected as the UI library because it implements a **component-based, declarative** rendering model well suited to complex form-heavy enterprise applications. Order entry decomposes naturally into reusable units (toolbar, header, tab panels, modals). React’s virtual DOM reconciler provides efficient updates when stop lists or dispatch board rows change frequently.

**TypeScript** extends JavaScript with **static typing**. In a TMS, numerous entities (orders, stops, power units) share overlapping field names with different shapes (`dateFrom` vs `date_from` from the API). Explicit interfaces and union types (e.g. application modes `VIEW | CREATE | EDIT | SEARCH`) reduce runtime defects and improve maintainability in a codebase that may evolve across academic and production contexts. TypeScript integrates natively with Vite and enables compile-time verification via `tsc` before production builds.

### 2.2 Tailwind CSS (Styling)

**Tailwind CSS** applies a **utility-first** styling methodology: atomic classes (e.g. `flex`, `border-gray-200`, `text-sm`) are composed directly in JSX. For a thesis prototype and operational demo, this approach accelerates iteration compared to authoring large bespoke stylesheets, while preserving visual consistency across Dispatch Board, Order Entry, and modal dialogs. Tailwind’s build step purges unused utilities, keeping production CSS bundles comparatively small. The design language (neutral grays, accent blues, status-colored badges) supports **information-dense logistics UIs** without custom CSS architecture overhead.

### 2.3 Vite (Build Tooling)

**Vite** serves as the frontend bundler and development server. Its native ES-module-based dev server offers rapid cold start and hot module replacement, which is pedagogically valuable during iterative UI development. Production builds invoke TypeScript compilation followed by Rollup-based bundling. Vite’s environment variable convention (`import.meta.env.VITE_*`) cleanly separates API endpoint configuration from source code.

### 2.4 FastAPI (Application Tier)

**FastAPI** is a modern Python web framework built on **Starlette** (ASGI) and **Pydantic**. Justification for its use includes:

- **Automatic OpenAPI documentation** derived from type hints and response models, facilitating API exploration during development.
- **High performance** relative to traditional synchronous Flask patterns, adequate for the request volumes expected in academic and pilot deployments.
- **Native async-ready stack**, allowing future extension (e.g. WebSockets for live dispatch boards) without framework migration.
- **Declarative validation** through Pydantic models that mirror the frontend’s JSON contracts.

FastAPI’s dependency injection system integrates cleanly with SQLAlchemy session lifecycle management.

### 2.5 SQLAlchemy (Object-Relational Mapping)

**SQLAlchemy** provides a **mature ORM** and SQL expression language for Python. It abstracts dialect differences, expresses relationships (`relationship()`, `ForeignKey`), and supports eager loading (`joinedload`) to mitigate N+1 query problems when returning orders with nested stops. For thesis work, SQLAlchemy also offers pedagogical clarity: students can inspect generated SQL, reason about transactions (`commit`, `rollback`), and relate object graphs to relational theory.

The ORM layer isolates route handlers from raw SQL string construction, reducing injection risk and centralizing schema definitions in `models.py`.

### 2.6 SQLite (Persistence)

**SQLite** is an embedded, file-based relational database engine. Its selection is justified by:

- **Zero external server dependency** — the entire database resides in `tms.db`, simplifying setup for evaluators, classmates, and thesis examiners.
- **ACID transactional semantics** sufficient for single-user and small-team concurrent access patterns typical of academic demonstrations.
- **Adequate performance** for datasets on the order of thousands of orders and stops.

The trade-off is limited concurrent write scalability compared to PostgreSQL or MySQL; this is acceptable for the project scope and can be documented as a known limitation with a clear migration path (change `DATABASE_URL`, adjust connection arguments).

### 2.7 Pydantic (Data Validation)

Although subsumed under FastAPI, **Pydantic v2** merits explicit mention: it enforces structural validation on all inbound API payloads, coerces types, and produces machine-readable validation errors. Field aliases reconcile **snake_case** (database/Python convention) with **camelCase** (JavaScript convention), a recurring integration challenge in full-stack systems.

### 2.8 Ancillary Libraries

- **Uvicorn** — ASGI server hosting the FastAPI application.
- **Lucide React** — consistent iconography in toolbars and modals.
- **Python `random` / `datetime` (seed script)** — generation of reproducible test datasets (`seed.py`).

---

## 3. Database Design

### 3.1 Design Principles

The persistence model follows **relational normalization** for core entities, with selective **denormalization** on the `orders` table for fleet assignment snapshots (`truck`, `trailer`, `driver1`, `driver2` stored as strings rather than foreign keys). This denormalization preserves historical assignment labels even if master fleet records change later—a common pattern in operational logistics systems.

Semi-structured attributes (general references, notes, additional rating lines) are stored as **JSON text columns** (`general_meta`, `extra_charges`, `extra_json` on stops) to avoid excessive junction tables in a prototype schema while remaining extensible.

### 3.2 Core Tables

#### 3.2.1 `orders`

Central fact table representing a freight load / shipment record.

| Concept | Columns (representative) |
|---------|--------------------------|
| Identity | `id`, `order_number` (unique), `ref_number` |
| Parties | `customer`, `dispatcher`, `bill_to` |
| Lifecycle | `status`, `invoice_status`, `is_hold`, `hold_reason` |
| Cargo | `freight_type`, `weight`, `pallets`, `cases`, `is_hazmat`, `is_high_value`, `equipment_required` |
| Temperature | `temp_type`, `temp_min`, `temp_max`, `precool` |
| Commercial | `rate_method`, `rate`, `rate_units`, `revision` |
| Fleet snapshot | `truck`, `trailer`, `driver1`, `driver2` |
| Audit | `added_by`, `added_at` |
| Extensions | `general_meta` (JSON text), `extra_charges` (JSON text) |

**Status values** used operationally include: `AVAILABLE`, `PREASSIGNED`, `IN PROGRESS`, `DELIVERED`, and `VOID`.

#### 3.2.2 `stops`

Child records defining the geographic and temporal structure of an order’s route.

| Concept | Columns (representative) |
|---------|--------------------------|
| Identity | `id`, `order_id` (FK → `orders.id`) |
| Routing | `sequence`, `stop_type` (e.g. PU, DEL) |
| Location | `location_name`, `address1`, `address2`, `city`, `state`, `zip_code` |
| Schedule | `date_from`, `time_from`, `date_till`, `time_till` |
| Execution | `actual_in`, `actual_out` |
| Contact | `contact_name`, `phone`, `email` |
| Flags | `is_strict`, `notes` |
| Extensions | `extra_json` (JSON text: references, comments, split metadata) |

#### 3.2.3 `customers`

Brokers / shippers with `name`, `mc_number`, `dot_number`, `rating`, address fields, and `status`.

#### 3.2.4 `dispatchers`

Operational staff with `name`, `office`, `manager`, and `status`.

#### 3.2.5 `drivers`

Fleet personnel with `name`, `phone`, `license_number`, and `status`.

#### 3.2.6 `trucks`

Power units (tractor) identified by numeric `unit_number`, plus `make_model`, `vin`, `plate_number`, and `status`.

#### 3.2.7 `trailers`

Equipment identified by numeric `unit_number`, `type` (Van, Reefer, Flatbed), `plate_number`, and `status`.

#### 3.2.8 `power_units`

**Composition entity** binding fleet resources for dispatch:

| Column | Role |
|--------|------|
| `name` | Human-readable label (e.g. PU-147) |
| `truck_id` | FK → `trucks.id` |
| `trailer_id` | FK → `trailers.id` (optional) |
| `driver_id` | FK → `drivers.id` (primary driver) |
| `driver2_id` | FK → `drivers.id` (optional co-driver) |
| `dispatcher_id` | FK → `dispatchers.id` (optional) |
| `status` | ACTIVE / INACTIVE |

#### 3.2.9 Supporting Tables

| Table | Purpose |
|-------|---------|
| `locations` | Reusable address book for stop autocompletion |
| `freight_types` | Reference list (General, Produce, Hazmat, …) |
| `equipment_types` | Required equipment codes (V, R, F, …) |
| `extra_charges` | Legacy/auxiliary charge lines linked to orders (ORM model present; primary rating uses `orders.extra_charges` JSON) |
| `order_logs` | Audit trail entries (`user`, `action`, `details`, `timestamp`) |

### 3.3 Entity–Relationship Overview

```
customers ──────────────┐
dispatchers ────────────┼──► (referenced by name on orders)
locations ──────────────┘      (embedded in stops)

trucks ◄────┐
trailers ◄──┼── power_units ──► (assign copies fleet fields to orders)
drivers ◄───┤
dispatchers ◄┘

orders (1) ──────< (N) stops
orders (1) ──────< (N) extra_charges  [optional ORM usage]
orders (1) ──────< (N) order_logs
```

**Cardinality summary:**

| Relationship | Cardinality | Implementation |
|--------------|-------------|----------------|
| Order → Stop | **One-to-Many** | `Stop.order_id` foreign key; `cascade="all, delete-orphan"` on ORM relationship |
| PowerUnit → Truck / Trailer / Drivers / Dispatcher | **Many-to-One** each | Foreign keys on `power_units` |
| Order ↔ PowerUnit | **Logical, denormalized** | Assignment copies unit numbers and driver names onto `orders`; not a formal FK |

### 3.4 Referential Integrity and Cascades

Deleting an order through ORM cascades removes dependent stops. Updating an order **replaces** the entire stop set: existing rows for that `order_id` are deleted and re-inserted from the submitted payload, simplifying sequence reindexing and validation at the cost of regenerating stop primary keys.

### 3.5 Schema Evolution

SQLite lacks native `ALTER TABLE` richness of enterprise databases; the project implements **`_migrate_sqlite()`** at application startup, adding columns such as `actual_in`, `actual_out`, and `extra_charges` if absent. This pragmatic approach suits prototype lifecycles but would be replaced by Alembic or similar in production.

---

## 4. Core Business Logic

### 4.1 Order Lifecycle and Stop Invariants

Order persistence enforces domain invariants in `_normalize_and_validate_stops`:

1. **Minimum cardinality**: at least two stops per order.
2. **Type constraints**: first stop must be type `PU` (pickup); last must be `DEL` (delivery).
3. **Sequence normalization**: stops are renumbered contiguously starting at 1 on save.

Search supports **wildcard filtering** via `ILIKE` patterns with optional `*` translated to SQL `%` wildcards across order number, reference, customer, dispatcher, status, and invoice status.

### 4.2 Fleet Preassignment and Dispatch

Fleet operations are decoupled into distinct API operations:

| Operation | Endpoint | Effect |
|-----------|----------|--------|
| Preassign | `PUT /orders/{id}/assign/{pu_id}` | Sets status to `PREASSIGNED`; copies truck, trailer, driver1, driver2 from resolved PowerUnit master records |
| Manual dispatch | `PUT /orders/{id}/dispatch` | Sets status to `IN PROGRESS` if truck assigned and order not VOID |
| Unassign | `PUT /orders/{id}/unassign` | Clears fleet fields; resets status to `AVAILABLE` |

Preassignment resolves foreign keys on the power unit to human-readable identifiers (unit numbers, driver names) stored denormalized on the order. This design supports Dispatch Board displays without joining four tables per row.

### 4.3 Active Dispatch Execution

**Active Dispatch Execution** is the operational subsystem whereby drivers or dispatchers record **actual arrival and departure times** at each stop, and the system **infers order-level status transitions** from those events. It bridges planning (scheduled `date_from` / `date_till`) and execution (actual_in / actual_out).

#### 4.3.1 Data Captured

Each stop maintains:

- `actual_in` — timestamp string representing arrival at the facility (nullable).
- `actual_out` — timestamp string representing departure (nullable).

The frontend **Dispatch Console** (`ActiveDispatchModal`) captures date and time in separate text fields with **keyboard shortcuts** (e.g. `n` for “now”, `t-1` for yesterday) shared with the Stops tab via `scheduleShortcuts.ts`. Values are combined client-side and transmitted to the API.

#### 4.3.2 API Endpoint: `PUT /stops/{stop_id}/actuals`

The handler `update_stop_actuals` performs:

1. **Partial update** of `actual_in` and/or `actual_out` from `StopActualsUpdate` payload.
2. **Validation**: `actual_out` cannot be persisted without a non-null `actual_in` on the same stop (HTTP 422).
3. **Parent order retrieval** and loading all stops ordered by `sequence`.
4. **Automatic status inference** (server-authoritative):

| Condition | Order status transition |
|-----------|-------------------------|
| Updated stop is the **first** stop (lowest `sequence`), `actual_in` is set, current status is `PREASSIGNED` | → `IN PROGRESS` |
| Updated stop is the **last** stop, `actual_out` is set, current status is `IN PROGRESS` | → `DELIVERED` |

5. **Transactional commit** of stop and order rows.

This rule set encodes a simplified operational model:

- **Arrival at the first pickup** while the load is merely preassigned effectively **starts** the trip (`IN PROGRESS`).
- **Departure from the final delivery** while the trip is active **completes** the trip (`DELIVERED`).

Intermediate stops do not directly change order status; their actuals support operational visibility and client-side sequencing rules.

#### 4.3.3 Client-Side Complementary Rules

The UI enforces additional constraints not all duplicated server-side:

- **Sequential completion**: stop *n* cannot accept actuals until stop *n−1* has `actual_out` (enforced in `ActiveDispatchModal` and `OperationsTab` presentation).
- **Chronology**: `actual_out` must not precede `actual_in` on the same stop.
- **Dispatch Board filtering**: only orders matching a power unit’s truck and statuses `PREASSIGNED` or `IN PROGRESS` appear in the active console; `DELIVERED` loads appear in **Unit History**.

These layers illustrate **defense in depth**: UX rules guide correct entry; API rules guarantee integrity and status consistency.

#### 4.3.4 Relationship to Manual Dispatch

`PUT /orders/{id}/dispatch` provides an explicit transition to `IN PROGRESS` without stop actuals (useful from Order Entry Operations tab). Active Dispatch Execution can alternatively trigger the same transition implicitly upon first-stop `actual_in`. In a production system, these paths would be harmonized under a single domain state machine; in this project they represent complementary entry points demonstrating both **explicit commands** and **event-driven inference**.

### 4.4 Rating and Additional Charges

The Rating module stores variable charges and deductions as JSON in `orders.extra_charges`:

```json
{
  "additions": [{ "id": 1, "description": "Detention", "amount": 150 }],
  "deductions": [{ "id": 2, "description": "Fuel advance", "amount": 75 }]
}
```

The client computes **Total Rate** as:

\[
\text{Total} = \text{Linehaul} + \sum(\text{additions}) - \sum(\text{deductions})
\]

where linehaul derives from flat rate or rate × units depending on `rate_method`. Persistence as JSON trades relational query power for implementation simplicity appropriate to a thesis prototype.

### 4.5 General Metadata and Stop Extensions

`general_meta` on orders stores nested structures for **general references** and **notes** (parallel arrays with type/value fields). `extra_json` on stops stores per-stop references, comments, and optional `splitPairId` for split-load scenarios. Both are serialized with `json.dumps` on write and parsed on read in the frontend.

---

## 5. API Endpoints Summary

The following table summarizes principal REST routes. Collection endpoints support **GET** (list) and **POST** (create); item endpoints support **PUT** (update). Unless noted, paths follow the pattern `/{resource}/` and `/{resource}/{item_id}`.

### 5.1 System

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check; returns `{ "status": "ok" }` |

### 5.2 Master Data (CRUD pattern)

| Resource | List / Create | Update | Delete |
|----------|---------------|--------|--------|
| Customers | `GET/POST /customers/` | `PUT /customers/{id}` | — |
| Dispatchers | `GET/POST /dispatchers/` | `PUT /dispatchers/{id}` | — |
| Locations | `GET/POST /locations/` | `PUT /locations/{id}` | — |
| Freight types | `GET/POST /freight_types/` | `PUT /freight_types/{id}` | — |
| Equipment types | `GET/POST /equipment_types/` | `PUT /equipment_types/{id}` | — |
| Drivers | `GET/POST /drivers/` | `PUT /drivers/{id}` | — |
| Trucks | `GET/POST /trucks/` | `PUT /trucks/{id}` | — |
| Trailers | `GET/POST /trailers/` | `PUT /trailers/{id}` | — |
| Power units | `GET/POST /power_units/` | `PUT /power_units/{id}` | `DELETE /power_units/{id}` |

The frontend **Resources** page additionally uses generic helpers `getResourceList(category)` and `saveResource(category, payload)` mapping to the above paths, and `deleteResource` for power unit removal.

### 5.3 Orders and Operational Workflow

| Method | Path | Description |
|--------|------|-------------|
| GET | `/orders/` | List/search orders (query params: `order_number`, `ref_number`, `customer`, `dispatcher`, `status`, `invoice_status`); returns orders with eagerly loaded stops |
| GET | `/orders/{order_id}` | Retrieve single order with stops |
| POST | `/orders/` | Create order; auto-generates order number if `NEW`; validates stops |
| PUT | `/orders/{order_id}` | Full update of order and stop replacement |
| PUT | `/orders/{order_id}/assign/{pu_id}` | Preassign order to power unit; status → `PREASSIGNED` |
| PUT | `/orders/{order_id}/dispatch` | Manual dispatch; status → `IN PROGRESS` |
| PUT | `/orders/{order_id}/unassign` | Clear fleet fields; status → `AVAILABLE` |

### 5.4 Stop Execution (Active Dispatch)

| Method | Path | Description |
|--------|------|-------------|
| PUT | `/stops/{stop_id}/actuals` | Update `actual_in` / `actual_out`; auto-transition order status per business rules |

**Request body** (`StopActualsUpdate`): optional `actualIn`, `actualOut` (camelCase) / `actual_in`, `actual_out` (snake_case).

### 5.5 Frontend API Client Mapping

The module `frontend/src/services/api.ts` centralizes access:

| Client method | HTTP mapping |
|---------------|--------------|
| `getOrders(params)` | `GET /orders/?…` |
| `getOrder(id)` | `GET /orders/{id}` |
| `createOrder(payload)` | `POST /orders/` |
| `updateOrder(id, payload)` | `PUT /orders/{id}` |
| `assignOrderToUnit(orderId, puId)` | `PUT /orders/{id}/assign/{puId}` |
| `dispatchOrder(orderId)` | `PUT /orders/{id}/dispatch` |
| `unassignOrder(orderId)` | `PUT /orders/{id}/unassign` |
| `updateStopActuals(stopId, in, out)` | `PUT /stops/{stopId}/actuals` |

---

## 6. Conclusion and Limitations

The TMS prototype demonstrates a **complete vertical slice** of transportation operations software: normalized master data, composite order aggregates, fleet assignment, execution-time capture with inferred lifecycle states, and financial rating extensions. The architecture prioritizes **clarity and evaluability** (SQLite file, REST JSON API, typed React client) over multi-tenant scalability.

Documented limitations suitable for thesis discussion include: single-file SQLite concurrency, denormalized fleet fields on orders, JSON columns for semi-structured data, stop replacement on update (loss of stop IDs from the client perspective), and dual pathways to `IN PROGRESS` status. Future work may introduce a formal state machine, PostgreSQL deployment, Alembic migrations, authentication/authorization, and event sourcing for audit-grade dispatch history.

---

## References (Technology Documentation)

- FastAPI — https://fastapi.tiangolo.com/
- React — https://react.dev/
- TypeScript — https://www.typescriptlang.org/
- SQLAlchemy — https://www.sqlalchemy.org/
- SQLite — https://www.sqlite.org/
- Tailwind CSS — https://tailwindcss.com/
- Pydantic — https://docs.pydantic.dev/

---

*Document generated from analysis of the TMS repository structure and source code. Intended as a technical annex for academic thesis work.*
