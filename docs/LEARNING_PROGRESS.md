# Knowvia learning and implementation progress

Last observed: 2026-12-10

## Current position

- Roadmap phase: Phase 4 — Authentication and authorization.
- Current milestone: Week 7 — Authentication.
- Status: Week 7 accepted on 2026-12-10. Real server-backed authentication is in place: `sessions` table migrated, `bcryptjs` password hashing, `POST /auth/register`, `POST /auth/login` (sets `HttpOnly`, `SameSite=Lax`, `Path=/` cookie `knowvia_sid`), `GET /auth/me`, `POST /auth/logout` (deletes DB session + clears cookie), NestJS `AuthGuard` protecting `/knowledge-bases` with real `req.user.id` replacing hardcoded `7n`, and frontend `request.ts` (`credentials: 'include'`), `AuthGuard` (`useQuery` + `retry: false`), `Login` (login/register), and `HeaderUserMenu` (real user + `queryClient.clear()`). User verified end-to-end browser flow. Next roadmap milestone is Week 8 resource permissions unless the user reprioritizes.
- Deferred reminder: Week 1–5 concept review (previously scheduled 2026-12-06) still pending if user wants to revisit.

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

## Latest checks — 2026-12-10

- Code inspection + user browser end-to-end confirmation:
  - `server/prisma/schema.prisma`: `Session` model (`id String @id`, `userId`, `expiresAt`, `createdAt`, `sessions_user_id_idx`, `@@map("sessions")`); `email` unique constraint removed via migration `20261209084241_allow_duplicate_email`.
  - `server/src/main.ts`: `enableCors({ origin: 'http://localhost:5173', credentials: true })` and `app.use(cookieParser())`.
  - `server/src/auth/`: `AuthServer`, `AuthController`, `AuthGuard`, `AuthModule`, `dto/auth.dto.ts` implementing register (`bcryptjs` hash), login (32-byte random hex session + `HttpOnly`/`SameSite=Lax` cookie), me, logout (`deleteMany` + `clearCookie`).
  - `server/src/knowledge-bases/`: `@UseGuards(AuthGuard)` on controller; `create`/`update` use `req.user!.id` instead of hardcoded `7n`.
  - Frontend: `src/api/request.ts` (`credentials: 'include'`), `src/api/auth.ts`, `src/router/AuthGuard.tsx` (`useQuery` `['auth', 'me']`, `retry: false`), `src/pages/Login/index.tsx` (login + register + password confirmation), `src/components/Layout/Header/HeaderUserMenu.tsx` (real user + `logout` + `queryClient.clear()`).
- Build check: All Week 7 frontend files passed `tsc -b` with 0 errors (pre-existing unrelated `src/api/documents.ts` mock import error remains).

## Current next task

Week 8: Resource permissions (owner/editor/viewer roles enforced on the backend for knowledge bases and reflected in UI).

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

Week 6:

- [x] A new database can be created from migrations and seeds. (accepted 2026-12-04)
- [x] Data survives service restarts. (accepted 2026-12-04)
- [x] Multi-write operations either complete together or roll back. (accepted 2026-12-04)

Week 7:

- [x] Passwords are never stored in plaintext. (`bcryptjs` hash cost 10; `passwordHash` omitted from responses)
- [x] Protected APIs reject unauthenticated requests. (`AuthGuard` on `/knowledge-bases` returns 401 when cookie missing/invalid/expired)
- [x] Login survives refresh and logout invalidates access. (user browser-confirmed register → login → refresh → create KB → logout → blocked)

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
- Knowledge bases a user can access come from `memberships` joined to `knowledge_bases` with `WHERE memberships.user_id = ?`. User 7 owns only 「产品手册」 via `owner_id`, and also reaches 「公开 FAQ」 through an editor membership.
- `@@unique([userId, knowledgeBaseId])` rejects a second membership for the same pair. The existing owner row stays, and the new row is not inserted. `@relation` adds a foreign key on the existing `user_id` column and does not add a column named `user`.
- A relation name such as `"KnowledgeBaseOwner"` only pairs `User.ownedKnowledgeBases` with `KnowledgeBase.owner`. It is not a column or table. Two foreign keys from `knowledge_bases` to `users` need two names, or `prisma migrate dev` stops before writing `CREATE TABLE`.
- For 「产品手册」 with `owner_id = 7` and `updated_by = 8`, 小明's `ownedKnowledgeBases` follows `owner_id` and includes that row. 小明's `updatedKnowledgeBases` follows `updated_by` and does not.
- `visibility String` generates `TEXT NOT NULL` only. Without a handwritten `CHECK`, `visibility = '公开'` is stored. Prisma does not copy the check from `docs/sql/01_schema.sql`.
- Adding that `CHECK` in a later migration fails while a row still stores 「公开」. The row remains, and the column stays without the check.
- After existing rows are updated to `public` or `private`, the new migration can add the `CHECK`. A later insert of 「公开」 is rejected and does not remove the valid 「产品手册」 row.
- `KnowledgeBasesService` still pushes new rows into its in-memory array. A create from the page is not written to PostgreSQL, so restarting Nest drops it. Seed rows stay in the database.
- The page reads `this.items`, so it shows the hardcoded `2John Brown` row and not the seeded 「产品手册」. `psql` shows the opposite, because those names were never inserted into each other's store.
- After `findAll` and `create` use Prisma, the page and `psql` both see seeded rows and newly created rows. Restarting Nest no longer drops a created knowledge base. The hardcoded `2John Brown` row disappears because it is not in PostgreSQL.
- Generating the Prisma Client from `schema.prisma` makes `prisma.knowledgeBase.create` compile. Without a migration, PostgreSQL has no `knowledge_bases` table, so that call fails and the row is not stored.
- Saving `schema.prisma` alone does not generate that client or create tables. The client method exists only after generation, and `knowledge_bases` exists only after the migration SQL runs.
- `npx prisma generate` writes the TypeScript client and does not create tables, so it can run while Postgres is stopped. `npx prisma migrate dev` connects, writes and runs the SQL, then generates the client again.
- `DATABASE_URL` chooses the database. A wrong port still lets `prisma generate` succeed, but `prisma migrate dev` cannot connect, so `localhost:5432/knowvia` never receives `knowledge_bases`.
- `npx prisma db seed` inserts rows after the tables exist. Migrate alone leaves `knowledge_bases` empty. Seeding before the migration fails because the table does not exist, and the user row is not stored.
- Week 6 does not run `docs/sql/01_schema.sql`. The database is started with `docker compose up`, and Prisma migrations create the tables.
- After migrate, seed before switching the service. With an empty table, both the page and `psql` miss 「产品手册」. The working order is compose up, migrate, seed, then Prisma-backed `create` and `findAll`.
- `prisma migrate dev` needs `schema.prisma` and `DATABASE_URL` first. Without them it does not write a `CREATE TABLE` migration, and `knowledge_bases` does not appear.
- A missing `schema.prisma` stops migrate with a file-not-found error before any connection. A missing `DATABASE_URL` also stops before connecting and writes no migration file.
- A wrong port is different: Prisma does try to connect, the connection fails, and no table is created. In both the missing-variable case and the wrong-port case, `knowledge_bases` does not appear.
- `datasource` plus `DATABASE_URL` selects the database. `generator client` selects the TypeScript client. Without that generator block, Prisma stops before writing `knowledgeBase.create` and before creating `knowledge_bases`.
- A relation such as `owner User` requires `model User` in the same `schema.prisma`. If that model is missing, migrate stops before connecting and does not create `knowledge_bases`.
- One missing model fails the whole schema. If `Message` points at `Conversation` and that model is absent, Prisma does not create the other models either, including `users` and `knowledge_bases`.
- Every relation must be written on both models. If `Message` points at `Conversation` but `Conversation` has no `messages Message[]`, migrate stops before creating any table, including `users`.
- The first `schema.prisma` needs `generator client`, `datasource db`, and all six models. A relation target or either side of a relation that is missing fails the whole file, so no table is created.
- Without `@@map("users")`, Prisma creates a table named `"User"`, the model name. `SELECT * FROM users` does not see it. Each model needs `@@map` to the Week 5 table name, and snake_case columns need `@map`.
- An unquoted mixed-case name is folded to lowercase, so `KnowledgeBase` is looked up as `knowledgebase`. The Prisma table without `@@map` is `"KnowledgeBase"` and is selected with quotes.
- `prisma migrate dev` on a non-empty database that has no `_prisma_migrations` history stops before `CREATE TABLE`. Existing rows such as 「产品手册」 stay. Week 6 starts from `docker compose down -v`, which deletes the `knowvia_pg_data` volume.
- Prisma 7 reads `DATABASE_URL` from `prisma.config.ts` after `import "dotenv/config"`. The URL is `postgresql://用户名:密码@主机:端口/数据库名`. A final segment of `database` looks for a database named `database`, while this compose file creates `knowvia`.
- Passwords must use salted slow hashes (`bcryptjs`/`argon2`), never plaintext or fast hashes; bcrypt embeds algorithm, cost, and salt inside the stored hash string so `compare` can re-hash with the same salt without reversing the hash.
- `HttpOnly` cookies prevent XSS JavaScript from reading credentials via `document.cookie`; cross-origin cookies require both frontend `credentials: 'include'` and backend CORS `credentials: true` with an explicit `origin` (never `*`).
- `SameSite=Lax` plus JSON-only APIs mitigate CSRF; `Path=/` ensures cookies are sent to all API routes; `Secure` is enabled in production HTTPS (`NODE_ENV === 'production'`).
- Server-side `sessions` (random 32-byte hex `id`) allow immediate logout/revocation via `deleteMany` (idempotent) + `clearCookie`; `401` means unauthenticated, `403` means authenticated without permission, `409` means data conflict.
- NestJS `AuthGuard` (`implements CanActivate`) validates the cookie once per request and attaches `req.user` for downstream controllers; modules share providers via `exports` + `imports: [XxxModule]`.
- Frontend `AuthGuard` restores login via `GET /auth/me` with `retry: false` (avoiding 401 retry delays) and checks `isPending` before `isError || !data`; logout calls `queryClient.clear()` so cached SPA data never leaks across accounts.

## Maintenance rules

- Update `Last observed` and verification evidence only after inspecting the live code or running the command.
- Move the current milestone only after all milestone acceptance items pass or the user explicitly reprioritizes the roadmap.
- Record durable learning outcomes, not a transcript of commands or temporary dead ends.
- Put roadmap changes in `PLANS.md` and architecture rationale in `docs/ARCHITECTURE_DECISIONS.md` instead of duplicating them here.
