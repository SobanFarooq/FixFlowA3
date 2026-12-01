# FixFlow — Project Tree & Build Spec (for Cursor)

> Put this file in the project at `docs/SPEC.md`. Also put the original assignment text in `docs/ASSIGNMENT.md`.
> Cursor must treat this spec as the source of truth. The assignment text wins if the two ever disagree.

## 0. Stack & versions (record these in README)

- Node.js 20 LTS, NestJS 10, TypeScript 5, Express platform
- `@nestjs/config`, `@nestjs/jwt`, `class-validator`, `class-transformer`
- `bcryptjs` (pure JS, no native build problems on Windows)
- Jest + Supertest for tests
- Storage: **in-memory** implementation behind the `FIXFLOW_STORE` token

## 1. Project tree

```
fixflow/
├── .env.example
├── .gitignore
├── nest-cli.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.build.json
├── README.md
├── docs/
│   ├── SPEC.md                      # this file
│   ├── ASSIGNMENT.md                # original brief
│   ├── ARCHITECTURE.md              # <= 2 pages: architecture, lifecycle, concurrency
│   └── evidence/                    # labeled screenshots + saved test output
├── postman/
│   ├── fixflow.postman_collection.json
│   └── fixflow.postman_environment.json   # baseUrl + token variables only, no real tokens
├── src/
│   ├── main.ts                      # /api prefix, global ValidationPipe, bootstrap
│   ├── app.module.ts                # wires modules, global guards/interceptor, middleware
│   ├── config/
│   │   ├── configuration.ts         # reads env: JWT_SECRET, JWT_EXPIRES_IN, PORT, SEED_ON_BOOT, LIFECYCLE_TRACE
│   │   └── env.validation.ts        # fail fast if JWT_SECRET missing
│   ├── common/
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts           # @Roles(Role.DISPATCHER)
│   │   │   ├── public.decorator.ts          # @Public() for register/login
│   │   │   ├── current-user.decorator.ts    # @CurrentUser() from req.user
│   │   │   └── trim.decorator.ts            # @Trim() and @NormalizeEmail() transforms
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts            # 401 on missing/invalid/expired
│   │   │   └── roles.guard.ts               # 403 on wrong role
│   │   ├── interceptors/
│   │   │   └── response-wrapper.interceptor.ts   # { success, data, requestId }
│   │   ├── middleware/
│   │   │   └── request-id.middleware.ts     # X-Request-Id + finish-time logging
│   │   ├── pipes/
│   │   │   ├── non-empty-body.pipe.ts       # rejects {} on PATCH
│   │   │   └── traced-validation.pipe.ts    # ValidationPipe subclass that logs a trace line
│   │   ├── dto/
│   │   │   └── pagination-query.dto.ts
│   │   ├── types/
│   │   │   ├── authenticated-user.ts        # { id, role, email }
│   │   │   └── express.d.ts                 # adds req.user and req.requestId
│   │   └── utils/
│   │       └── lifecycle-trace.ts           # logTrace(requestId, stage) behind LIFECYCLE_TRACE
│   ├── storage/
│   │   ├── storage.module.ts                # provides + exports FIXFLOW_STORE
│   │   ├── storage.tokens.ts                # export const FIXFLOW_STORE = 'FIXFLOW_STORE'
│   │   ├── fixflow-store.interface.ts       # typed contract
│   │   ├── in-memory.store.ts               # default implementation
│   │   └── entities/
│   │       ├── user.entity.ts
│   │       ├── category.entity.ts
│   │       ├── service-request.entity.ts
│   │       ├── assignment.entity.ts
│   │       ├── status-history.entity.ts
│   │       └── feedback.entity.ts
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts               # register, login
│   │   ├── auth.service.ts
│   │   └── dto/ register.dto.ts, login.dto.ts
│   ├── users/
│   │   ├── users.module.ts
│   │   └── users.service.ts                 # create, findByEmail, findById, listTechnicians, toSafeUser()
│   ├── categories/
│   │   ├── categories.module.ts
│   │   ├── categories.controller.ts
│   │   ├── categories.service.ts
│   │   └── dto/ create-category.dto.ts, update-category.dto.ts
│   ├── requests/
│   │   ├── requests.module.ts
│   │   ├── requests.controller.ts           # all /requests routes
│   │   ├── requests.service.ts              # create/list/get/edit/cancel
│   │   ├── workflow.service.ts              # assign/start/resolve/close/reopen
│   │   ├── feedback.service.ts
│   │   ├── request-access.policy.ts         # ownership + scoping rules (one place)
│   │   ├── request-transitions.ts           # allowed-transition table + canTransition()
│   │   └── dto/ create-request.dto.ts, update-request.dto.ts, list-requests-query.dto.ts,
│   │            assign.dto.ts, resolve.dto.ts, reopen.dto.ts, feedback.dto.ts
│   ├── reports/
│   │   ├── reports.module.ts
│   │   ├── reports.controller.ts            # GET /dashboard, GET /reports/technicians
│   │   └── reports.service.ts
│   └── seed/
│       ├── seed.module.ts
│       ├── seed.service.ts                  # idempotent: reset store, then insert seed data
│       ├── seed.data.ts
│       └── seed.ts                          # CLI entry: `npm run seed`
└── test/
    ├── jest-e2e.json
    ├── helpers/ create-app.ts, auth-helpers.ts
    ├── fakes/ fake-store.ts                 # second FIXFLOW_STORE implementation
    ├── unit/ request-transitions.spec.ts, ratings.spec.ts
    ├── e2e/
    │   ├── auth.e2e-spec.ts
    │   ├── categories.e2e-spec.ts
    │   ├── workflow.e2e-spec.ts             # happy path + feedback + dashboard
    │   ├── rejections.e2e-spec.ts           # validation / role / ownership / state errors
    │   ├── limits.e2e-spec.ts               # 5 active requests, 3 jobs, reopen limit
    │   ├── search-pagination.e2e-spec.ts
    │   ├── lifecycle.e2e-spec.ts            # request id, wrapper, 401/400 logs
    │   └── concurrency.e2e-spec.ts          # Promise.all competing assigns/creates
    └── store-replacement.spec.ts            # swaps FIXFLOW_STORE with fake, no service edits
```

**package.json scripts:** `build`, `start`, `start:dev`, `start:prod`, `seed`, `test`, `test:e2e`, `test:store-swap`.

## 2. Modules and dependency injection

| Module | Provides / exports | Imports |
|---|---|---|
| StorageModule | provides and exports `FIXFLOW_STORE` (`useClass: InMemoryStore`) | none |
| UsersModule | UsersService (exported) | StorageModule |
| AuthModule | AuthService, JwtModule (secret and expiry from ConfigService via `registerAsync`) | UsersModule |
| CategoriesModule | CategoriesService (exported) | StorageModule |
| RequestsModule | RequestsService, WorkflowService, FeedbackService, RequestAccessPolicy | StorageModule, UsersModule, CategoriesModule |
| ReportsModule | ReportsService | StorageModule, UsersModule |
| SeedModule | SeedService | StorageModule, UsersModule |

Rules:
- Controllers only handle HTTP (params, DTOs, calling a service). All business rules live in services.
- Services get the store with `@Inject(FIXFLOW_STORE) private readonly store: FixFlowStore`.
- **Never** call `new SomeService()` or `new InMemoryStore()` anywhere in `src/` (tests excepted for the fake).
- Global guards (`JwtAuthGuard`, then `RolesGuard`) and the interceptor are registered in `AppModule` via `APP_GUARD` / `APP_INTERCEPTOR`.
- Singleton services must hold **no per-request state**. User, filters and intermediate values stay in local variables.

## 3. Storage contract (custom injection token)

`FIXFLOW_STORE` is a string token. `FixFlowStore` exposes typed methods per entity plus one atomic runner.

```ts
export interface FixFlowStore {
  // users
  createUser(data: NewUser): User;
  findUserById(id: number): User | undefined;
  findUserByEmail(email: string): User | undefined;
  listUsers(filter?: { role?: Role }): User[];

  // categories
  createCategory(data: NewCategory): Category;
  updateCategory(id: number, patch: Partial<Category>): Category;
  findCategoryById(id: number): Category | undefined;
  findCategoryByName(name: string): Category | undefined;   // case-insensitive
  listCategories(filter?: { active?: boolean }): Category[];

  // requests, assignments, history, feedback
  insertRequest(data: NewRequest): ServiceRequest;
  updateRequest(id: number, patch: Partial<ServiceRequest>): ServiceRequest;
  findRequestById(id: number): ServiceRequest | undefined;
  listRequests(): ServiceRequest[];                         // service filters/sorts/paginates
  insertAssignment(data: NewAssignment): Assignment;
  listAssignmentsByRequest(requestId: number): Assignment[];
  insertHistory(data: NewHistory): StatusHistory;
  listHistoryByRequest(requestId: number): StatusHistory[]; // chronological
  insertFeedback(data: NewFeedback): Feedback;
  findFeedbackByRequest(requestId: number): Feedback | undefined;
  listFeedback(): Feedback[];

  // concurrency + reset
  atomic<T>(work: () => T): T;     // SYNCHRONOUS; all-or-nothing
  reset(): void;                   // used by seed and tests
}
```

**Concurrency strategy (explain this in ARCHITECTURE.md):**
- Node runs JavaScript on one thread. If a check and the write that depends on it happen inside **one synchronous function** (no `await` between them), no other request can run in the middle.
- `atomic(work)` runs `work` synchronously. If it throws, the store restores a snapshot (or undo log) taken before `work`, so a failed action leaves the request, assignment and history unchanged.
- Every limit check (5 active requests, 3 technician jobs) and every status change (compare old status, then write new status plus history) goes inside `store.atomic(...)`.
- Do slow async work (bcrypt hashing) **before** entering `atomic`, never inside it.
- In a real database the same idea is a transaction with row locks or optimistic version checks. Mention this in the doc.

**Second implementation:** `test/fakes/fake-store.ts` implements `FixFlowStore` in a tiny way (for example, plain arrays with fixed IDs). `store-replacement.spec.ts` builds a Nest testing module with `.overrideProvider(FIXFLOW_STORE).useClass(FakeStore)` and runs a service call, proving business code did not change. Save the output as evidence.

## 4. Entities

- **User:** id, fullName, email (normalized), passwordHash, role, `supportedCategoryIds: number[]` (technicians only), createdAt
- **Category:** id, name (unique, case-insensitive), description, active, createdAt, updatedAt
- **ServiceRequest:** id, title, description, categoryId, building, room, priority, status, requesterId, assignedTechnicianId (nullable), resolutionNote (nullable), resolvedByTechnicianId (nullable), createdAt, updatedAt
- **Assignment:** id, requestId, technicianId, assignedById, assignedAt, endedAt (nullable; set on reopen)
- **StatusHistory:** id, requestId, oldStatus (null for creation), newStatus, actorId, note (nullable), createdAt
- **Feedback:** id, requestId (unique), requesterId, technicianId, rating, comment (nullable), createdAt

IDs are auto-incrementing integers per entity type (separate counters). Use enums `Role`, `RequestStatus`, `Priority` from one shared file.

## 5. Validation rules (DTOs)

Global in `main.ts`:
```ts
app.useGlobalPipes(new ValidationPipe({
  transform: true, whitelist: true, forbidNonWhitelisted: true,
}));
```
Do NOT turn on `enableImplicitConversion`; convert numbers explicitly with `@Type(() => Number)`.

Custom decorators: `@Trim()` trims strings before validation. `@NormalizeEmail()` trims and lowercases. Whitespace-only text fails because `@IsNotEmpty()` runs after trim. **Never trim passwords.**

| DTO | Rules |
|---|---|
| RegisterDto | fullName 3–80 (trimmed), email valid, password 8–72 with ≥1 letter and ≥1 digit (regex), no other fields (role/id rejected by `forbidNonWhitelisted`) |
| LoginDto | email, password (non-empty string) |
| CreateCategoryDto | name 3–50, description 10–300, active optional real boolean (`@IsBoolean()`, so the string `"true"` fails) |
| UpdateCategoryDto | all optional, same rules, body must be non-empty |
| CreateRequestDto | title 5–100, description 20–1000, categoryId positive int, building 2–80, room 1–30, priority enum |
| UpdateRequestDto | same fields, all optional, non-empty body; status, requesterId, assignedTechnicianId, timestamps, history are rejected as unknown fields |
| ListRequestsQueryDto | search (optional string), categoryId (optional positive int), status (enum), priority (enum), page (int ≥1, default 1), limit (int 1–50, default 10) |
| AssignDto | technicianId positive int |
| ResolveDto | resolutionNote 20–1000 (trimmed) |
| ReopenDto | reason 10–500 (trimmed) |
| FeedbackDto | rating int 1–5, comment optional ≤500 |

Route IDs: `@Param('id', ParseIntPipe)`. Malformed IDs (`abc`, `1.5`) → 400. Also reject ID ≤ 0 (small custom `PositiveIntPipe` is fine).
Empty update bodies → `NonEmptyBodyPipe` → 400.

## 6. Authentication & authorization

- Register: always creates REQUESTER. Check email uniqueness on the normalized email → 409 on duplicate. Hash with bcryptjs (10 rounds). Response returns the user **without** passwordHash.
- Login: wrong email or password gives the same generic 401 message. Returns `{ accessToken }`, signed with `JWT_SECRET`, expiry from `JWT_EXPIRES_IN` (for example `1h`).
- `JwtAuthGuard` (global, skipped by `@Public()`): verify token, load the user, attach `req.user = { id, role, email }`. Missing, invalid or expired → 401.
- `RolesGuard` (global, after the JWT guard): reads `@Roles(...)`; wrong role → 403.
- **Ownership is NOT in guards.** It lives in `RequestAccessPolicy`, called by services. Guards run before pipes, so they must not rely on a transformed DTO.
- Seed technician and dispatcher accounts only through the seed command. No public privileged route exists.

Role matrix (enforce with `@Roles` plus policy):

| Endpoint | Role | Extra rule |
|---|---|---|
| POST /requests | REQUESTER | ≤5 active requests |
| GET /requests, GET /requests/:id | any authenticated | scoped by role |
| PATCH /requests/:id, POST /:id/cancel | REQUESTER | owner, status OPEN |
| POST /:id/assign | DISPATCHER | OPEN, tech eligible, capacity <3 |
| POST /:id/start, /:id/resolve | TECHNICIAN | must be the assigned technician |
| POST /:id/close, /:id/reopen | REQUESTER | owner, status RESOLVED |
| POST /:id/feedback | REQUESTER | owner, status CLOSED, one only |
| categories POST/PATCH | DISPATCHER | |
| GET /categories | any authenticated | returns active only |
| GET /dashboard | any authenticated | role-specific payload |
| GET /reports/technicians | DISPATCHER | ratings |

## 7. Workflow state machine

Allowed transitions (everything else → 409):

| From → To | Actor |
|---|---|
| OPEN → ASSIGNED | Dispatcher (eligible technician with free capacity) |
| OPEN → CANCELLED | Owner |
| ASSIGNED → IN_PROGRESS | Assigned technician |
| IN_PROGRESS → RESOLVED | Assigned technician (resolutionNote) |
| RESOLVED → CLOSED | Owner |
| RESOLVED → OPEN | Owner (reason) |

`request-transitions.ts` holds this as a data table and a `canTransition(from, to)` helper. Unit-test it for every pair.

**Check order inside each action** (important for correct status codes):
1. Request exists? → 404
2. Actor allowed for this request (ownership or assigned technician)? → 403
3. Transition valid from the current status? → 409
4. Other rules (capacity, active limit, note length handled earlier by DTO) → 409
5. Write everything inside `store.atomic`: update request, add assignment if needed, add history row.

Details:
- **Create:** inside `atomic`: count the requester's active requests (status not CLOSED/CANCELLED); if ≥5 → 409; insert the request with status OPEN; insert history (`null → OPEN`, note "Request created"). Category must exist (404) and be active (409).
- **Edit / cancel:** owner only, status OPEN only. Edit changes only the allowed fields plus `updatedAt`, adds no history. Cancel adds a history row.
- **Assign:** technician must exist with role TECHNICIAN (404 otherwise); `supportedCategoryIds` must include the request category (409); technician's count of requests with status ASSIGNED or IN_PROGRESS must be <3 (409). Set `assignedTechnicianId`, insert Assignment, status → ASSIGNED, add history. All inside one `atomic`.
- **Start / resolve:** `request.assignedTechnicianId === actor.id`, else 403. Resolve stores `resolutionNote` and `resolvedByTechnicianId = actor.id`.
- **Close:** owner only; status → CLOSED.
- **Reopen:** owner only; count active requests of the owner; if ≥5 → 409 (see Decisions, item 1). Set `endedAt` on the current Assignment, `assignedTechnicianId = null`, clear `resolutionNote`, status → OPEN, add history with the reason as note. History and old assignments are kept.
- **Feedback:** owner (else 403), status CLOSED (else 409), no existing feedback for this request (else 409). Save `technicianId = request.resolvedByTechnicianId`. This gives correct attribution after reopen and reassignment, since the last successful resolve overwrites it.

## 8. Search, scoping, pagination

Scope **first**, then filter, then count, then paginate:
1. Start from all requests. REQUESTER → `requesterId === user.id`. TECHNICIAN → `assignedTechnicianId === user.id`. DISPATCHER → all.
2. Apply together: case-insensitive `title` contains `search` (trimmed), `categoryId`, `status`, `priority`.
3. Sort by `createdAt` desc, then `id` desc.
4. `totalItems` = count after steps 1–2. Slice for the page.

Response data: `{ items: [...], pagination: { page, limit, totalItems, totalPages } }`.

Details endpoint returns `{ request, assignment (current or null), history (chronological) }`. A technician can view history only for requests currently assigned to them. A requester only their own. Existing but not permitted → 403. Missing → 404.

## 9. Dashboard & reports

`GET /api/dashboard`, computed from stored data on every call:
- REQUESTER: `{ countsByStatus }` for their own requests (include all statuses with 0 where none).
- TECHNICIAN: `{ countsByStatus, currentWorkload }` where workload = ASSIGNED + IN_PROGRESS.
- DISPATCHER: `{ countsByStatus, countsByCategory, technicianWorkloads: [{ technicianId, fullName, workload }] }`.

`GET /api/reports/technicians` (dispatcher): `[{ technicianId, fullName, feedbackCount, averageRating }]`. `averageRating` is rounded to 2 decimals, or `null` when there is no feedback.

## 10. Request lifecycle & cross-cutting

Order Nest executes: **middleware → guards → interceptor (before) → pipes → controller → service → interceptor (after) → response**.

- **RequestIdMiddleware** (applied to all routes): `req.requestId = randomUUID()`, set header `X-Request-Id`. On `res.on('finish')` log `method path status durationMs requestId`. Never log body, passwords, tokens or the Authorization header. This runs for rejected requests too, because middleware always runs.
- **ResponseWrapperInterceptor** (global): `map(data => ({ success: true, data, requestId }))`. Do not wrap twice (skip if already shaped like that). Do not catch errors; Nest's standard exception responses stay as they are. HTTP status stays as set by the controller (`@HttpCode(200)` on actions, 201 on creates).
- **Lifecycle evidence:** instrument `POST /api/requests`. When `LIFECYCLE_TRACE=true`, each stage calls `logTrace(requestId, 'STAGE')`:
  `middleware`, `JwtAuthGuard`, `RolesGuard`, `interceptor:before`, `pipe:validation` (via `TracedValidationPipe`), `controller`, `service`, `interceptor:after`.
- Collect three captured logs for `docs/evidence/`:
  1. Success: all stages in order, then the finish log with 201.
  2. 401 (no token): middleware → JwtAuthGuard stops. RolesGuard, interceptor, pipe, controller, service are skipped. Finish log shows 401.
  3. 400 (bad body): middleware → guards → interceptor before → pipe fails. Controller and service are skipped. Interceptor after is not reached with data. Finish log shows 400.
- Explain in ARCHITECTURE.md why the finish log still captures failures: it hangs on the response `finish` event from middleware, not on the interceptor.
- Binding scope table (put in the doc): middleware = global; JwtAuthGuard and RolesGuard = global (`APP_GUARD`); interceptor = global (`APP_INTERCEPTOR`); ValidationPipe = global; ParseIntPipe = per-parameter.

## 11. Seed data (`npm run seed`)

- 4 categories: Electrical, Plumbing, IT Support, Furniture (each with a 10+ char description).
- Users: 2 requesters, 3 technicians, 1 dispatcher. Give technicians different `supportedCategoryIds` (for example one Electrical+Plumbing, one IT Support, one Furniture+Electrical) so the unsupported-category test is easy.
- Representative requests: a few in OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, with matching history. Include at least one CLOSED request with feedback.
- Demo passwords are listed in README (for example `Demo1234`). They are clearly demo-only.
- `SeedService.run()` calls `store.reset()` first, so it is repeatable.

**Important limitation (document in README):** the store lives in memory, so a separate `npm run seed` process cannot fill the memory of an already running server. So:
- `SEED_ON_BOOT=true` (default in `.env.example`) seeds when the server starts, so `npm run start:dev` has data immediately.
- `npm run seed` runs the same SeedService in a standalone context and prints the demo accounts and counts (used to prove the seed command works).
- Tests call `SeedService.run()` in `beforeEach` to reset.
- Restarting the server resets all data.

## 12. Tests to write (map to the acceptance scenarios)

1. Auth: register, login, duplicate email 409, wrong password 401, role escalation attempt 400, no password hash in responses.
2. Tokens: missing / garbage / expired token → 401 (sign an expired token in the test). Cross-role calls → 403. Another requester's record → 403.
3. Full happy path OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED, then feedback, then dashboard counts.
4. Validation: short description, unknown field, malformed ID, bad enum, bad pagination (`page=0`, `limit=51`, `limit=1.5`, `page=abc`).
5. Limits: sixth active request → 409; fourth active job for a technician → 409; unsupported category → 409.
6. Order errors: resolve before start → 409; unassigned technician → 403; edit/cancel after assignment → 409.
7. Reopen: with reason, assignment cleared, history kept; reopen rejected at the 5-active limit.
8. Feedback: early → 409, duplicate → 409, average rating, attribution after reopen and reassignment to a different technician.
9. Search + filters + pagination + user scoping + totals; category deactivation blocks new requests but old ones remain; seed reset works.
10. Lifecycle: `X-Request-Id` header, `{ success, data, requestId }` wrapping, logs for success/401/400.
11. Store replacement with the fake store.
12. Concurrency: `Promise.all` of 5+ simultaneous assigns to one technician with 2 current jobs → exactly 1 succeeds; simultaneous creates for a requester with 4 active → exactly 1 succeeds; history count increases by exactly the number of successes.

## 13. Decisions made where the assignment is ambiguous (put in README "Known limitations/decisions")

1. **Reopen limit.** A RESOLVED request already counts as active. The brief still demands rejecting a reopen when the owner "already has five active requests". Rule used: count the owner's active requests including the one being reopened; if the count is ≥5, reject with 409. This is the only reading that makes the required "reject a reopen that exceeds the limit" scenario testable.
2. **Error codes for missing referenced records.** Nonexistent category or technician ID → 404. Inactive category on create → 409. User exists but is not a technician → 404 ("technician not found").
3. **403 vs 404.** Missing record → 404. Existing but not yours → 403. Ownership is checked before status rules, so status details never leak.
4. **Technician visibility after reopen.** Reopen clears the assignment, so that technician no longer sees the request. Their historical feedback attribution is unaffected.
5. **Edit history.** Editing fields is not a status change, so it creates no history row.

## 14. README checklist

Student name and roll number · tested Node and NestJS versions · install / configure / seed / start / test commands · demo accounts table · endpoint list with sample payloads · storage reset behavior · known limitations and the decisions above.

## 15. Suggested build order (give Cursor ONE phase at a time)

1. **Scaffold:** `nest new`, install packages, config module, `main.ts` (prefix, ValidationPipe), middleware (request ID + finish log), interceptor, enums, `.env.example`.
2. **Storage:** token, interface, entities, `InMemoryStore` with `atomic`, `reset`, per-entity counters.
3. **Users + Auth:** DTOs, bcryptjs hashing, JWT, `@Public`, `@Roles`, both guards, `/auth/register`, `/auth/login`.
4. **Categories:** CRUD, list active, unique name check.
5. **Requests part 1:** DTOs, create (with limit), list (scope/filter/paginate), details, edit, cancel.
6. **Workflow:** transitions table, assign, start, resolve, close, reopen, history, assignment records.
7. **Feedback + Reports:** feedback rules, dashboard, technician report.
8. **Seed:** seed data + seed CLI + `SEED_ON_BOOT`.
9. **Lifecycle tracing:** `TracedValidationPipe`, `logTrace` calls, `LIFECYCLE_TRACE` flag.
10. **Tests:** unit, e2e per section 12, fake store, concurrency.
11. **Docs and Postman:** README, ARCHITECTURE.md, Postman collection with test scripts, evidence captured, zip as `RollNumber.zip` (exclude `node_modules`, `dist`, real `.env`).

## 16. Cursor rules (save as `.cursor/rules/fixflow.mdc`)

```
---
alwaysApply: true
---
- Read docs/SPEC.md before each task. Implement only the requested build phase.
- NestJS 10 + TypeScript strict. Controllers are thin; business rules live in services.
- Inject the store only via @Inject(FIXFLOW_STORE). Never `new` a service or store in src/.
- Every check-then-write must run inside store.atomic() with no await inside it.
- Never log or return passwords, hashes, tokens, or Authorization headers.
- Do not put ownership checks in guards; use RequestAccessPolicy in services.
- Check order for actions: 404 exists -> 403 permitted -> 409 state/limits -> write.
- After each phase: run build, lint, and tests, and fix errors before stopping.
- Do not add features, libraries, or files outside the spec.
```
