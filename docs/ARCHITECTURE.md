# FixFlow — Architecture & Lifecycle (≤ 2 pages)

## Modules & dependency injection
- **StorageModule** (global) provides and exports the `FIXFLOW_STORE` token bound to
  `InMemoryStore`. Every other module imports it (directly or transitively) and injects the
  store by token: `@Inject(FIXFLOW_STORE) store: FixFlowStore`.
- **UsersModule** (UsersService, exported) — persistence + safe projection (no hashes).
- **AuthModule** — AuthService + global `JwtModule` (secret/expiry from ConfigService).
- **CategoriesModule**, **RequestsModule** (RequestsService, WorkflowService,
  FeedbackService, RequestAccessPolicy), **ReportsModule**, **SeedModule**.
- Controllers are thin (HTTP only). All rules live in services. No service or store is
  created with `new` in `src/`. Singletons hold no per-request state; identity, filters and
  intermediate values are locals. Per-request tracing uses `AsyncLocalStorage`.

## Custom injection token & replaceable storage
`FIXFLOW_STORE` (string token) + typed `FixFlowStore` contract. `StorageModule` binds the
in-memory implementation. `test/store-replacement.spec.ts` rebinds the same token to a tiny
`FakeStore` via `.overrideProvider(FIXFLOW_STORE).useClass(FakeStore)` and runs a real
service call with **no business-code change** (the fake starts ids at 1000, proving the swap).

## Concurrency strategy
Node runs JavaScript on one thread. A check and the write that depend on it execute inside
one **synchronous** function (`store.atomic(work)`) with no `await` between them, so no other
request can interleave. `atomic` snapshots state (deep clone) and restores it if `work` throws,
so a failed action leaves request, assignment and history unchanged. Every limit check (5 active
requests, 3 technician jobs) and every status change (compare old status, then write new status
plus history) runs inside `atomic`. Slow async work (bcrypt hashing) happens **before** entering
`atomic`. A database version would use a transaction with row locks / optimistic version checks.

## Request lifecycle (order Nest executes)
`middleware → guards (JwtAuthGuard, RolesGuard) → interceptor(before) → pipes →
controller → service → interceptor(after) → response`.

Binding scope:
| Component | Scope |
|---|---|
| RequestIdMiddleware | global (`forRoutes('*')`) |
| JwtAuthGuard, RolesGuard | global (`APP_GUARD`, in that order) |
| ResponseWrapperInterceptor | global (`APP_INTERCEPTOR`) |
| TracedValidationPipe | global (`useGlobalPipes`) |
| PositiveIntPipe / NonEmptyBodyPipe | per-parameter |

- **Middleware** assigns `X-Request-Id`, logs `method path status duration requestId` on the
  response `finish` event (so rejected requests are logged too). Never logs secrets.
- **Interceptors** wrap success as `{ success, data, requestId }`, never catch errors, never
  double-wrap, and keep the controller's status code.
- **Guards run before pipes**, so ownership is enforced in services/`RequestAccessPolicy`,
  never in a guard that assumes a transformed DTO.

### Observed execution (instrumented POST /api/requests)
- **Success (201):** JwtAuthGuard → RolesGuard → interceptor:before → pipe:validation →
  controller → interceptor:after → finish log 201.
- **Auth failure (401, no token):** JwtAuthGuard stops. RolesGuard, interceptor, pipes,
  controller, service are skipped. Finish log shows 401.
- **Validation failure (400):** guards + interceptor:before + pipe run, pipe rejects.
  Controller/service and interceptor:after are skipped. Finish log shows 400.

Evidence: `docs/evidence/lifecycle-logs.txt`, `lifecycle-success.txt`, `lifecycle-401.txt`,
`lifecycle-400.txt`, plus test output.