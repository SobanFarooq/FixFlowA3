# FixFlow — Assignment Brief (original)

> FixFlow - Campus Maintenance and Service Dispatch System

A university currently receives maintenance complaints through phone calls and informal
messages. Requests for faulty projectors, leaking pipes, electrical faults, and network
problems are frequently duplicated, assigned to the wrong technician, or marked complete
without confirmation. The facilities office needs a secure system to manage the complete
maintenance workflow and keep a reliable record of every action.

You have been hired as a backend developer to build FixFlow using NestJS and TypeScript.
Campus members submit service requests, a dispatcher assigns suitable technicians,
technicians record progress, and the requester confirms completion and provides feedback.
The system must enforce role permissions and valid status transitions through the API.

## Expected outcome
Deliver a runnable API with three roles, a complete request workflow, validated inputs,
controlled access, request tracing, and reproducible evidence of both successful and
rejected operations.

## Requirements (summary)
1. User accounts and access control (15) — register/login, JWT auth, roles + ownership.
2. Service catalog and request discovery (15) — categories, search/filter, pagination.
3. Service request and dispatch workflow (25) — create/manage, assign, progress, audit.
4. Dashboards and feedback (15) — role summaries, feedback, technician ratings.
5. NestJS architecture and validation (20) — modules/DI, FIXFLOW_STORE token, DTOs, pipes.
6. Request lifecycle and cross-cutting behavior (10) — middleware, interceptor, evidence.

## HTTP contract
Base prefix `/api`. Status codes: 201 create, 200 read/action, 400 validation, 401 auth,
403 forbidden, 404 missing, 409 duplicate/capacity/invalid transition.

See `docs/SPEC.md` for the full build specification used to implement this project.