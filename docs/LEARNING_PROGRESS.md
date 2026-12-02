# Knowvia learning and implementation progress

Last observed: 2026-12-01

## Current position

- Roadmap phase: Phase 3 — Relational data and persistent CRUD.
- Current milestone: Week 6 — Prisma and persistence.
- Status: Week 5 accepted and user can recreate DB (compose up, schema/seed/query via docker cp + psql -f). Next: Week 6 Prisma — map DATA_MODEL, migrations/seed, replace in-memory KB persistence.
- Deferred reminder: Week 1–5 concept review scheduled for **Sunday 2026-12-06** (user request 2026-12-01; earlier Week 1+2 review from 2026-11-25 is included).

## Observed implementation

- The frontend uses React, TypeScript, Vite, Ant Design, React Router, and Zustand.
- Login, knowledge-base list, knowledge-base detail, upload modal, tab navigation, and chat layout prototypes exist.
- Protected routes currently use a mock token stored in `localStorage`; there is no real backend authentication yet.
- Knowledge-base list/create/detail adapters target `http://localhost:3000`; documents still use mock adapters.
- The upload modal posts to a mock external endpoint; document parsing and persistence do not exist yet.
- Route-level lazy loading is implemented; lazy page exports live in `src/router/LazyPages.tsx`.
- Repository-level roadmap, progress, and architecture-decision documents are now established and routed through `AGENTS.md`.
- TanStack Query is installed and QueryClientProvider is connected.
- Typed adapters exist for `ListKnowledgeBases`, `getKnowledgeBase`, and `createKnowledgeBase` (HTTP). `updateKnowledgeBase` exists but currently uses `POST` instead of `PATCH` and is unused by pages. No delete adapter yet.
- List page creates knowledge bases with `useMutation` and invalidates `['knowledge-bases', 'list']`.
- Nest backend lives under `server/` (ESM): `GET /health`, knowledge-bases module with list/create/read/update/delete in memory. Controllers delegate to services. Missing id → `NotFoundException` (404). Empty-name → 400 not implemented yet.
- `server/src/main.ts` enables CORS for `http://localhost:5173`.

## Verification evidence

Observed on 2026-11-05:

- `npm run lint`: passed.
- `npm run build`: passed after rerunning outside the sandbox; the initial sandbox run failed with `spawn EPERM` while loading Vite configuration.
- Shared user, knowledge-base, document, chat-session, and message types exist in `src/types/domain.ts`.
- No explicit `any` occurrences were found in `src`; core search handlers use explicit input types and the login failure handler uses `unknown`.
- Knowledge-base and document mock arrays are consolidated in `src/mocks/knowledgeBases.ts`.
- Week 2 inspection: resource routes and route-param ID reads are implemented for detail/chat; their tab keys use resource paths, and MainLayout synchronizes selection from the URL. Browser back/forward and refresh remain unverified. Inspected on 2026-11-06: KnowledgeBaseBoundary now validates ID format and resource existence, renders NotFound on failure, and wraps detail/chat through nested routes; a sibling wildcard route handles unmatched paths. Browser behavior remains unverified. Inspected on 2026-11-10: detail now reads/writes saved name and docStatus filters, restores form fields, and derives table data from the current resource and saved filters. Follow-up inspection confirmed that query tabKey now includes the leading slash and matches tab keys, and submit no longer restores stale form values. Query restoration and close cleanup are connected in code. The user reports success; browser interaction has not been independently verified.
- `tsconfig.app.json` does not enable `strict`; passing the build does not demonstrate strict-mode safety.

## Latest checks — 2026-11-20

- `npm run lint`: passed after fixing `AddModal` catch handling and removing an empty `onChange` block in `UploadModal`.
- `npx tsc -b`: passed.
- `AddModal` now ignores Ant Design validation failures (`errorFields`) and only `message.error`s real API failures; `./index.css` import restored; description rule message localized.
- `createKnowledgeBase` returns `{ ...nextKnowledge }` (copy).
- Code inspection: Boundary rejects non-positive-integer IDs synchronously and uses `getKnowledgeBase` for existence (`NotFoundError` → NotFound).
- User report 2026-11-20: browser create knowledge base → list refresh succeeded (mutation + `invalidateQueries` path).
- List page still contains obsolete commented manual-request code.
- User deferred Week 1+2 concept review and entered Week 3.

## Latest checks — 2026-11-24

- Code inspection: `server` knowledge-bases Service/Controller implement in-memory CRUD; `NotFoundException` on missing ids.
- Code inspection: frontend `request` helper + list/create/get hit real API; CORS enabled in `main.ts`.
- `updateKnowledgeBase` still sends `POST` (should be `PATCH`); unused by UI. Delete adapter not present.
- End-to-end browser CRUD through real API and empty-input 400 not yet verified in this check.

## Latest checks — 2026-11-25

- Frontend adapters: `PATCH` update and `DELETE` remove present in `src/api/knowledgeBases.ts`.
- User curl: empty-name `POST /knowledge-bases` returns `400` + `Bad Request`.
- Code inspection: `create` uses `BadRequestException` after trim; prefer `name?.trim() ?? ''` if `name` may be missing.
- User browser confirm 2026-11-25: list+create against Nest; Network showed 201 (POST create), 200 (GET list refetch), 204 CORS preflight.

## Latest checks — 2026-11-26

- Code inspection: Zod schemas for create/update; `StandardSchemaValidationPipe` + `exceptionFactory` → `VALIDATION_ERROR`; Param id uses `z.coerce.number().int().positive()`.
- Curl: `GET /knowledge-bases/abc` → 400 `{ code: VALIDATION_ERROR, ... }`; `GET /knowledge-bases/99999` → 404 `{ code: KB_NOT_FOUND, message: ... }`.
- Frontend `request` attaches `error.code` and maps 404 / `KB_NOT_FOUND` → `NotFoundError`. Minor: else-branch should use `body?.message` when `body` may be null.
- Code inspection 2026-11-26: list adapter sends `page`/`pageSize`/`q`; list page query key includes them; table pagination uses `data.total`. Browser click-through not done. `onFinish` still calls `refetch()` on the previous query key. Column sorters still sort only the current page.

- User Swagger UI 2026-11-27: `GET /knowledge-bases/9999` → 404 `KB_NOT_FOUND`; list with `page`/`pageSize` → 200 `{ items, total, page, pageSize }`. `id=abc` was blocked by Swagger UI before the request (`Value must be an integer`), so the server `VALIDATION_ERROR` was not shown in that try.

- Code inspection 2026-11-27: Zod create/update/list schemas, global validation pipe with `VALIDATION_ERROR`, Service 404 uses `KB_NOT_FOUND`, list returns `{ items, total, page, pageSize }`, Swagger UI mounted at `/api` before `listen`. Frontend list sends `page`/`pageSize`/`q` and pages with `total`. `request` branches on `code` / status, and displays `message`.

- Code inspection 2026-11-30: third header click resets sort to `updatedAt` + `desc`. `findAll` compares numbers with subtraction and strings with `localeCompare`.

## Latest checks — 2026-12-01

- Interactive Week 5 tutoring with user: UNIQUE vs single-column indexes, leftmost prefix, JOIN vs LEFT JOIN, COUNT(*) returns 0 (not NULL) when no rows, messages scoped by conversation_id (no knowledge_base_id on messages), pagination LIMIT/OFFSET formula, create-KB needs transaction for knowledge_bases + memberships owner row.
- User correctly rewrote membership→users JOIN, accessible-KB JOIN, and explained why UNIQUE (user_id, knowledge_base_id) is not enough alone for knowledge_base_id-only member lists.
- Docker Desktop installed after `wsl --install` + reboot. Direct `docker.io` pull timed out; `docker.m.daocloud.io/library/postgres:16-alpine` pull succeeded and was tagged as `postgres:16-alpine`.
- `docker compose up -d` started `knowvia-db` healthy on `5432`. Applied `docs/sql/01_schema.sql` + `02_seed.sql` + `03_queries.sql`.
- Observed query results: S1 names `产品手册`, `公开 FAQ`; S2 `doc_count=12`; S3 four messages for conversation 42 ordered by `created_at`; S4 page 2 returned `b.pdf`, `a.pdf`.

## Current next task

Week 6: introduce Prisma against the running Postgres, map `docs/DATA_MODEL.md` into a schema, add migrations/seed, and replace the in-memory knowledge-base repository with persistent CRUD.

## Current milestone acceptance

Week 1:

- [x] Production build passes.
- [x] Lint passes.
- [x] Core form and page handlers use explicit safe types instead of `any`.
- [x] Repeated mock knowledge-base data has one typed source of truth.
- [ ] Week 1 concepts and important fixes have been reviewed with the user. (scheduled Sunday 2026-12-06, with Weeks 2–5)

Week 2:

- [x] Pages no longer import business data arrays directly.
- [x] Refresh, browser back/forward, and invalid identifiers behave predictably. (code-verified; dedicated browser click-through not separately reported)
- [x] Query invalidation refreshes a changed list. (user browser-confirmed create→list refresh)
- [ ] Week 2 concepts reviewed with the user. (scheduled Sunday 2026-12-06, with Weeks 1 and 3–5)

Week 3:

- [x] NestJS backend with health and knowledge-base modules exists. (code-inspected)
- [x] In-memory knowledge-base list/create/read/update/delete endpoints work. (code-inspected; user-reported route checks)
- [x] Frontend completes a CRUD flow through the real HTTP API. (user browser list+create 2026-11-25; adapters include update/delete)
- [x] Controllers delegate business logic to services. (code-inspected)
- [x] Invalid input returns 400 and missing resources return 404. (404 code-inspected; 400 user curl-confirmed 2026-11-25)

Week 4:

- [x] Invalid query values are rejected consistently. (list query schema; Swagger blocks `page=0` from the published minimum; invalid id curl returned `VALIDATION_ERROR`)
- [x] The frontend renders stable error codes without parsing arbitrary strings. (`request` reads `code`; 404 / `KB_NOT_FOUND` becomes `NotFoundError`; visible text still uses `message`)
- [x] Every implemented endpoint is callable from the generated API documentation. (Swagger UI at `/api`; user executed list and get; remaining routes are on the same generated document)

Week 5:

- [x] The entity relationships and constraints are documented and explainable. (`docs/DATA_MODEL.md` + interactive review 2026-12-01)
- [x] Representative SQL queries return the intended results. (Docker Postgres 2026-12-01: S1–S4 matched seed expectations)
- [x] Index choices have a stated query need. (reviewed with user: leftmost prefix; UNIQUE vs `memberships(knowledge_base_id)`, etc.)

## Active blockers

None. Week 5 complete. Local `knowvia-db` was removed so the user can recreate it; Week 6 still needs Postgres via `docker compose up` before Prisma.

## Learning record

- Ant Design table columns can be typed with `ColumnsType<T>` so sorter and render callbacks infer the row type.
- Route-level `lazy` and `Suspense` can reduce the initial bundle, but helper placement must remain compatible with the configured fast-refresh lint rule.
- A successful production build and a successful lint run are separate quality signals; both are required by the current milestone.
- Client UI state (tabs, form drafts) stays in Zustand; server-owned lists and resource detail belong in TanStack Query with stable query keys.
- Nested resource queries can share a parent key such as `['knowledge-bases', id]` so Boundary and child pages reuse the same cached metadata.
- API adapters should own mock filtering and copying so pages express resource identity (`knowledgeBaseId`) instead of importing arrays and filtering locally.
- `useMutation` runs write operations; `onSuccess` + `invalidateQueries` marks matching `useQuery` caches stale so the UI refetches instead of manually patching local table state.
- Form `validateFields` failures also reject into `catch`; distinguish them from API failures before showing a generic error toast.
- Nest: Controller owns HTTP; Service owns business rules; `findIndex` returns `-1` when missing; array index ≠ business `id`.
- Browser CORS failures appear in the browser Network/Console; Nest often still handled the request or never saw a blocked response as an app error.
- Shared frontend `request` helper centralizes base URL, JSON headers, and mapping 404 → `NotFoundError`.
- A Zod schema is the runtime contract; `z.infer` disappears after compile. Query strings arrive as strings, so numbers use `z.coerce.number()`.
- List responses need `items` and `total`. The page number belongs in the TanStack Query key, so changing pages fetches a different cache entry.
- Swagger UI can refuse a value before any HTTP request is sent. A Server response block means Nest handled it.
- Controller methods receive already-validated input and call the service. Existence checks stay beside the data lookup.
- Primary keys are stable row identities; foreign keys enforce that referenced rows exist.
- User↔knowledge-base access with roles is many-to-many via `memberships`; `owner_id` alone cannot store multiple members.
- `UNIQUE(user_id, knowledge_base_id)` allows one membership row per pair; role changes use UPDATE, not a second INSERT.
- Messages belong to conversations; conversations belong to knowledge bases. Index `documents(knowledge_base_id)` for per-KB document lists. Multi-row creates need transactions.
- `object_key` is the object-storage locker key; file bytes stay out of Postgres. `messages.role` marks speaker (user/assistant), distinct from membership roles. Message body column is `content`.
- Representative reads: memberships⋈knowledge_bases for accessible KB names; `COUNT(*)` on documents by `knowledge_base_id`; messages by `conversation_id` ordered by `created_at`.
- Composite UNIQUE `(user_id, knowledge_base_id)` prevents duplicate pairs and helps filters on leftmost `user_id`; `knowledge_base_id`-only member lists need an index whose leftmost column is `knowledge_base_id`.
- `JOIN` keeps only matched pairs; `LEFT JOIN` keeps the left row and fills right columns with NULL when unmatched. Pick the joined table by which display field is missing.
- `COUNT(*)` over zero matching rows returns one row with value 0, not NULL and not an empty result set. Indexes affect speed, not correctness of the count.
- Pagination needs stable `ORDER BY`; `OFFSET = (page - 1) * pageSize`. Creating a knowledge base must transactionally insert both `knowledge_bases` and the owner `memberships` row.
- Docker Hub may be unreachable; a mirror pull + local tag can unblock `postgres:16-alpine`. Compose maps host `5432` to the container; schema/seed/query scripts under `docs/sql/` are the Week 5 executable contract.
- Prisma runs inside the Nest process and turns client calls into SQL. PostgreSQL stores the rows, so restarting Nest leaves them in place while the database container is still up.
- `prisma.knowledgeBase.create` sends one `INSERT`. PostgreSQL checks the foreign key inside that statement. A missing `owner_id` fails the statement and does not leave a `knowledge_bases` row. TypeScript still accepts `ownerId: 99999` because it is a number.
- An already-applied migration is not re-run when its file is edited. Adding a column is a new migration (`ALTER TABLE`). Replaying migrations on an empty database recreates the table shape only, not existing rows such as 「产品手册」.
- Migrations create empty tables. Seed inserts development rows after migrations, users before knowledge bases so `owner_id` satisfies the foreign key. Restarting Nest does not restore missing seed rows, and it does not remove rows already stored in PostgreSQL.
- Creating a knowledge base writes `knowledge_bases` and an owner `memberships` row. Without a transaction, a failed second insert leaves the knowledge base behind. A rollback removes both writes from that attempt.
- `documentCount` is `COUNT(*)` of `documents` for that `knowledge_base_id`, not a column on `knowledge_bases`. A new document row is included in the next list count without updating the knowledge base. Counting once per row after the list query is an N+1: 1 list query plus 10 counts is 11 queries. The count should come back in the same list query.
- List `createdBy` is `users.display_name` joined through `knowledge_bases.owner_id`. Renaming the user changes the next list without updating the knowledge base. A name copied onto the knowledge base row stays at the old value.
- List queries filter, then `ORDER BY`, then `LIMIT`/`OFFSET`. Page 2 with page size 10 uses `OFFSET 10` and returns the 11th–20th rows of the full ordered set. `total` counts every matching row, not the current page length. Sorting only the already-fetched page does not produce that global slice.
- `documents.knowledge_base_id REFERENCES knowledge_bases (id)` has no `ON DELETE CASCADE`. Deleting a knowledge base that still has a document fails the whole `DELETE` with a foreign-key error, and both rows stay.
- `ON DELETE CASCADE` on one child foreign key deletes those child rows as part of deleting the parent. Another child table without `CASCADE` still rejects the `DELETE`. A failed statement keeps the document rows too.
- If no other child row points at the knowledge base, `ON DELETE CASCADE` on `documents` deletes those document rows and the knowledge base in the same `DELETE`.
- Knowvia's Week 5 foreign keys have no `ON DELETE CASCADE`. Deleting a knowledge base deletes messages, conversations, documents, and memberships first, then the knowledge base, in one transaction. If a later delete fails, the rollback restores the earlier deletes from that attempt.
- The list response stays `KnowledgeBaseType`: `createdBy` is `users.display_name`, and `documentCount` is the document count. Returning a raw `knowledge_bases` row leaves those two frontend fields empty.
- Create requests send only `name` and optional `description`. The service supplies `visibility` and the seed user's `owner_id`, then inserts the owner `memberships` row in the same transaction. `owner_id` and `visibility` are `NOT NULL`, so inserting only the request fields fails and leaves no row.
- `visibility` must be `'public'` or `'private'`. The Chinese word 「公开」 passes `NOT NULL` and fails the `CHECK`. The insert is rejected and no knowledge-base row remains. A missing seed user fails the `owner_id` foreign key instead, and the owner membership is not inserted.
- In Prisma, `@@map("knowledge_bases")` and `@map("owner_id")` keep the PostgreSQL table and column names. Without `@@map`, the first migration creates a table named `KnowledgeBase`.
- `ownerId Int @map("owner_id")` puts the `owner_id` column into the migration's `CREATE TABLE`. The `@relation` line puts `REFERENCES users(id)` into that same migration. Prisma does not read `docs/sql/01_schema.sql`, so removing `@relation` leaves an integer column with no foreign key.
- Saving `schema.prisma` does not create tables. `prisma migrate dev` compares the database, writes a SQL migration, and executes it. A later column is a new migration. `docs/sql/01_schema.sql` stays a Week 5 reference and is not the way to build the database.
- A Prisma relation needs both sides. `knowledge_bases.owner_id` is the foreign-key column. If `User` has no matching `KnowledgeBase[]` field, `prisma migrate dev` stops before creating the tables.
- `knowledgeBases KnowledgeBase[]` on `User` does not add a column to `users`. Each knowledge base keeps its own id and its `owner_id` on `knowledge_bases`.
- Listing the knowledge bases a user owns queries `knowledge_bases` with `WHERE owner_id = ?`. That Prisma array field is only this lookup path.

## Maintenance rules

- Update `Last observed` and verification evidence only after inspecting the live code or running the command.
- Move the current milestone only after all milestone acceptance items pass or the user explicitly reprioritizes the roadmap.
- Record durable learning outcomes, not a transcript of commands or temporary dead ends.
- Put roadmap changes in `PLANS.md` and architecture rationale in `docs/ARCHITECTURE_DECISIONS.md` instead of duplicating them here.
