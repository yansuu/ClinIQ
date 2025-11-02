## ClinIQ Monorepo

ClinIQ is a lightweight scheduling system for solo doctors. The repository is organised as an npm workspace and contains an Express API, a React SPA, and a shared package that holds the TypeScript domain types consumed by both apps.

### Repository structure

- `apps/backend`: Express REST API that powers public booking and doctor management endpoints. Persistence is handled by a simple JSON file at `apps/backend/data/db.json`.
- `apps/frontend`: Vite + React SPA with public booking and doctor dashboard flows, powered by TanStack Query.
- `packages/shared`: Shared TypeScript types for appointments, availability slots, and related domain objects.

### Prerequisites

- Node.js ≥ 20 (enable Corepack so npm versions stay in sync).

### Installation

```bash
npm install
```

All workspace dependencies are installed in one go.

### Environment variables

**Backend (`apps/backend/.env`)**

- `PORT` (optional, default `4000`): HTTP port for the API server.
- `DOCTOR_ACCESS_TOKEN` (optional, default `doctor-secret`): token required for doctor endpoints; the frontend forwards it in the `x-cliniq-admin-token` header.
- `CORS_ORIGIN` (optional, default `*`): allowed CORS origin.

**Frontend (`apps/frontend/.env.local`)**

- `VITE_API_BASE_URL`: base URL of the backend, e.g. `http://localhost:4000`.
- `VITE_DOCTOR_TOKEN`: must match `DOCTOR_ACCESS_TOKEN` so doctor actions are enabled. When unset these flows are read-only.

### Workspace scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start backend (Express) and frontend (Vite) concurrently. |
| `npm run test` | Run all workspace tests (Jest for backend, Vitest for frontend). |
| `npm run test -- --run` | Run frontend Vitest suite once (skip watch mode). |
| `npm run build` | Build all workspaces; frontend assets output to `apps/frontend/dist`. |
| `npm run lint` | Lint all workspaces via the root ESLint config. |

Each workspace also exposes its own scripts; call them with `npm run <script> --workspace=@cliniq/<name>`.

### Local development

1. Create the `.env` files for backend and frontend as listed above.
2. Run `npm run dev`. The backend exposes `http://localhost:4000/health`, the frontend runs at `http://localhost:5173`.
3. In the browser:
   - `/book`: public booking form sorted by availability.
   - `/doctor`: doctor dashboard for managing availability and appointments (requires `VITE_DOCTOR_TOKEN`).

> Doctors can publish availability windows of any length (in 30-minute increments, e.g. 10:00-15:00). The public booking page converts them into 30-minute bookable segments.

### Build & deploy

```bash
npm run build
```

- Backend TypeScript compiles with `tsc -p apps/backend/tsconfig.build.json`, outputting to `apps/backend/dist`. Deploy by running `node dist/index.js` on Node 20.
- Frontend bundles via Vite; distribute `apps/frontend/dist` on any static host.

### Testing

- Backend: `npm run test --workspace=@cliniq/backend` (Jest, with isolated JSON persistence per test via `resetDatabase`).
- Frontend: `npm run test --workspace=@cliniq/frontend -- --run` (Vitest + Testing Library; currently covers the booking happy path).

Add additional tests when modifying APIs, React Query flows, or UI edge cases, then run `npm run test` to ensure the suite stays green.

### API overview

Every endpoint returns JSON.

**Public (`/api/public`)**

- `GET /availability`: list available segments (scheduled appointments removed).
- `POST /appointments`: create an appointment (`slotId`, `startTime`, `patientName`, `patientPhone`).

**Doctor (`/api/doctor`, requires `x-cliniq-admin-token`)**

- `GET /availability`: list all availability slots.
- `POST /availability`: create a slot.
- `PUT /availability/:id`: update a slot.
- `DELETE /availability/:id`: delete a slot.
- `GET /appointments`: list appointments with slot details.
- `PATCH /appointments/:id/status`: update status (`Scheduled`, `Completed`, `No-show`).

### Data storage

The backend uses `apps/backend/data/db.json` as a simple persistent store. The file is auto-created on first run and reset during tests. For production use, swap this out for a proper database or mount it on persistent storage.

### Roadmap ideas

- Expand frontend tests to cover loading/error states and doctor dashboard CRUD paths.
- Abstract the persistence layer to make migrations to real databases straightforward.
- Add end-to-end coverage (Playwright/Cypress) for full booking flows.

