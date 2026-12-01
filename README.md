# FixFlow — Campus Maintenance and Service Dispatch System

A NestJS + TypeScript backend API that manages the complete campus maintenance workflow:
requesters submit service requests, dispatchers assign eligible technicians, technicians
record progress, and requesters confirm completion and leave feedback. Role permissions and
status transitions are enforced by the API.

## Student / Roll Number
- **Student name:** _(Your Name)_
- **Roll number:** _(Your Roll Number)_

> Fill in the two fields above before submitting. The submission ZIP must be named `RollNumber.zip`.

## Tested versions
- **Node.js:** 20 LTS (also verified on Node 24)
- **NestJS:** 10.x
- **TypeScript:** 5.x
- **Express** platform, in-memory storage behind the `FIXFLOW_STORE` token.

## Installation & configuration
```bash
npm install
copy .env.example .env      # Windows; on Linux/macOS: cp .env.example .env
```
Edit `.env` and set a strong `JWT_SECRET` (≥ 16 chars). Key settings:
| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `JWT_SECRET` | `change_this...` | JWT signing secret (required) |
| `JWT_EXPIRES_IN` | `1h` | Access token lifetime |
| `SEED_ON_BOOT` | `true` | Seed demo data when the server starts |
| `LIFECYCLE_TRACE` | `true` | Print lifecycle trace lines |

## Commands
```bash
npm run build         # compile to dist/
npm run start:dev     # run in watch mode (seeds on boot if SEED_ON_BOOT=true)
npm run start:prod    # run compiled build (node dist/main)
npm run seed          # run the seed CLI standalone (prints demo accounts + counts)
npm test              # unit + store-replacement tests
npm run test:e2e      # end-to-end API tests (supertest)
npm run lint          # eslint
```

## Demonstration accounts (seeded, password `Demo1234`)
| Role | Email |
|---|---|
| Requester | alice@campus.edu |
| Requester | bob@campus.edu |
| Technician (Electrical, Plumbing) | carol@campus.edu |
| Technician (IT Support) | david@campus.edu |
| Technician (Furniture, Electrical) | eva@campus.edu |
| Dispatcher | frank@campus.edu |

Public `POST /api/auth/register` always creates a **REQUESTER**; supplying `role`, `id`, or any
other field is rejected with 400. Privileged accounts exist only through the seed command.

## Storage reset behavior
Storage is **in-memory**. `SeedService.run()` calls `store.reset()` first, so seeding is
repeatable. Because a separate `npm run seed` process cannot fill an already-running server's
memory:
- `SEED_ON_BOOT=true` seeds when the server starts (default), so `npm run start:dev` has data.
- `npm run seed` runs the same logic standalone to prove the command works.
- Tests call `SeedService.run()` in `beforeEach` to reset.
- **Restarting the server resets all data.**

## API endpoints (base prefix `/api`)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Register requester (201) |
| POST | `/auth/login` | public | Login, returns `accessToken` (200) |
| GET | `/categories` | any auth | List active categories |
| POST | `/categories` | dispatcher | Create category (201) |
| PATCH | `/categories/:id` | dispatcher | Update / deactivate (200) |
| POST | `/requests` | requester | Create request (201) |
| GET | `/requests` | any auth | Scoped, filtered, paginated list |
| GET | `/requests/:id` | any auth | Details: request + assignment + history |
| PATCH | `/requests/:id` | requester | Edit own OPEN request (200) |
| POST | `/requests/:id/cancel` | requester | Cancel own OPEN request (200) |
| POST | `/requests/:id/assign` | dispatcher | Assign technician `{ technicianId }` (200) |
| POST | `/requests/:id/start` | technician | Start assigned work (200) |
| POST | `/requests/:id/resolve` | technician | Resolve `{ resolutionNote }` (200) |
| POST | `/requests/:id/close` | requester | Confirm completion (200) |
| POST | `/requests/:id/reopen` | requester | Reopen `{ reason }` (200) |
| POST | `/requests/:id/feedback` | requester | Feedback `{ rating, comment? }` (200) |
| GET | `/dashboard` | any auth | Role-specific summary |
| GET | `/reports/technicians` | dispatcher | Ratings per technician |

All successful JSON responses are wrapped as `{ success: true, data, requestId }` and carry an
`X-Request-Id` header. Errors use standard NestJS responses (no stack traces).

### Sample payloads
Create request:
```json
{
  "title": "Projector broken in Hall A",
  "description": "The ceiling projector in Hall A does not turn on during lectures.",
  "categoryId": 1,
  "building": "Science Block",
  "room": "A-101",
  "priority": "HIGH"
}
```
Assign: `{ "technicianId": 3 }` · Resolve: `{ "resolutionNote": "Replaced the bulb and tested it." }`
· Reopen: `{ "reason": "The problem returned after a day." }` · Feedback: `{ "rating": 5, "comment": "Great" }`

## Status codes
201 create · 200 read/action · 400 validation · 401 auth · 403 forbidden · 404 missing ·
409 duplicate / capacity / invalid transition. Missing record → 404; existing but not yours → 403
(ownership checked before state details).

## Architecture & lifecycle
See `docs/ARCHITECTURE.md` (≤ 2 pages) and `docs/SPEC.md`. Evidence is in `docs/evidence/`
(success/401/400 request IDs + wrapping, lifecycle logs, store-replacement and test output).

## API collection
Import `postman/fixflow.postman_collection.json` and
`postman/fixflow.postman_environment.json` (variables only, no real tokens). Run the
"Auth" folder first to populate tokens, then "Happy path workflow" and "Rejected requests".

## Known limitations / decisions
1. **Reopen limit.** A RESOLVED request already counts as active. Reopen is rejected when the
   owner's active count (including the one being reopened) is ≥ 5 — the only reading that makes
   the required "reject a reopen that exceeds the limit" scenario testable.
2. **Missing referenced records.** Nonexistent category/technician → 404; inactive category on
   create → 409; an existing user who is not a technician → 404 ("Technician not found").
3. **403 vs 404.** Missing → 404; existing but not permitted → 403 (ownership before status).
4. **Technician visibility after reopen.** Reopen clears the assignment, so that technician no
   longer sees the request; historical feedback attribution is unaffected.
5. **Edit history.** Editing fields is not a status change, so it adds no history row.
6. **In-memory store.** Data is lost on restart; use `SEED_ON_BOOT` for a populated demo.
7. **Refresh tokens / logout revocation** are not implemented (optional, not assessed).