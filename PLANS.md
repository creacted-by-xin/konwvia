# Knowvia full-stack learning roadmap

## Purpose

Build Knowvia into a deployable, interview-ready knowledge-base, RAG, and AI Agent application while learning full-stack and AI engineering through small, working product increments. The roadmap uses a production-style dual-service architecture: React + NestJS (TypeScript) for business APIs, authentication, RBAC, and file workflows, paired with a dedicated Python (FastAPI) service for document extraction, RAG, Agent orchestration, and evaluation (see `docs/ARCHITECTURE_DECISIONS.md`, ADR-011).

## Target product

The MVP should support:

- User registration, login, logout, and session recovery.
- Public and private knowledge bases with owner, editor, and viewer permissions enforced on the server.
- Knowledge-base CRUD, search, sorting, and pagination.
- Document upload, object storage, asynchronous parsing, state machine tracking, retry, and deletion.
- Structure-aware text extraction, traceable chunking, embeddings, hybrid retrieval (BM25 + pgvector) with Rerank, and grounded source citations.
- Agentic workflows: hand-rolled tool-calling ReAct loop, LangGraph stateful Agentic RAG, multi-agent coordination, short/long-term memory with context budgets, human-in-the-loop confirmation, and MCP tool integration.
- Streaming conversations (SSE with tool-call status), conversation history, cancellation, and error recovery.
- Production LLM resilience (fallback, retries, cost/TTFT tracking), Tracing, quantitative Eval benchmarks, automated tests, containerized startup, deployment, logs, and backups.

## Planned stack

| Area | Choice | Introduction point |
| --- | --- | --- |
| Web | React, TypeScript, Vite, Ant Design | Already present |
| Routing and UI state | React Router, Zustand | Already present |
| Server state | TanStack Query | Phase 1 |
| Business API | Node.js, TypeScript, NestJS, OpenAPI | Phase 2 |
| Database | PostgreSQL, Prisma | Phase 3 |
| File storage | S3-compatible storage, MinIO locally | Phase 5 |
| Jobs | Redis, cross-language async job dispatch | Phase 5 |
| AI & Agent service | Python, uv, FastAPI, Pydantic, LangGraph, MCP | Phase 6 |
| Retrieval | PostgreSQL with pgvector, BM25 hybrid search, Rerank | Phase 6 |
| Streaming | Server-Sent Events (FastAPI -> NestJS auth proxy -> React) | Phase 6 |
| Observability & Eval | Structured Tracing, fixed benchmark Eval suite | Phase 6 |
| Testing | Vitest, Supertest, pytest, Playwright | Introduced incrementally; consolidated in Phase 7 |
| Delivery | Docker Compose and CI | Phase 7 |

The status and rationale of these choices belong in `docs/ARCHITECTURE_DECISIONS.md`.

## Learning method

Use roughly 20% of available time for concepts and official documentation, 60% for implementation, 10% for tests and failure cases, and 10% for review and notes. If a nominal week is too short, extend it instead of skipping acceptance criteria.

Every feature is complete only when:

- Its domain and API data have explicit types.
- Loading, empty, success, and failure states are handled where applicable.
- Inputs and permissions are validated at the responsible boundary.
- At least one success path and one important failure path are verified.
- Relevant commands have been run and the observed result is recorded.

## Phase 1 — Frontend engineering baseline

### Week 1: TypeScript and quality baseline

Learn:

- Interfaces, type aliases, unions, generics, narrowing, `unknown`, and utility types.
- React event and form types, Ant Design table types, linting, type-checking, and bundling.

Build:

- Define shared `User`, `KnowledgeBase`, `Document`, `Conversation`, and `Message` domain types.
- Remove explicit and implicit `any` from the current core pages.
- Remove unused imports and resolve router fast-refresh lint violations.
- Consolidate duplicated mock data without changing visible behavior.

Acceptance:

- `npm run build` passes.
- `npm run lint` passes.
- The core page and form handlers no longer use explicit `any`.

### Week 2: Frontend data boundaries

Learn:

- Client state versus server state, custom hooks, query caching, request states, cancellation, and dynamic routes.

Build:

- Adopt resource-oriented routes such as `/knowledge-bases/:knowledgeBaseId`.
- Add a typed API client and feature-specific API modules.
- Add TanStack Query and move asynchronous business data out of Zustand.
- Give list and detail pages loading, empty, and error states using a temporary async data adapter.

Acceptance:

- Pages no longer import business data arrays directly.
- Refresh, browser back/forward, and invalid identifiers behave predictably.
- Query invalidation refreshes a changed list.

## Phase 2 — HTTP and backend foundations

### Week 3: Node.js, HTTP, and NestJS

Learn:

- The Node.js event loop, promises, error propagation, HTTP methods and status codes.
- NestJS modules, controllers, services, providers, and dependency injection.

Build:

- Add a TypeScript backend with health and knowledge-base modules.
- Implement in-memory knowledge-base list, create, read, update, and delete endpoints.
- Connect the frontend API client to the backend.

Acceptance:

- The frontend completes a CRUD flow through the real HTTP API.
- Controllers delegate business logic to services.
- Invalid input returns 400 and missing resources return 404.

### Week 4: API contracts

Learn:

- DTO validation, CORS, pagination, sorting, filtering, error contracts, and OpenAPI.

Build:

- Add validated request DTOs and global error handling.
- Add server-side pagination, keyword search, and sorting.
- Generate an OpenAPI document and expose interactive API documentation.

Acceptance:

- Invalid query values are rejected consistently.
- The frontend renders stable error codes without parsing arbitrary strings.
- Every implemented endpoint is callable from the generated API documentation.

## Phase 3 — Relational data and persistent CRUD

### Week 5: PostgreSQL and data modeling

Learn:

- Tables, keys, constraints, relationships, joins, indexes, transactions, and query plans.

Build:

- Model users, knowledge bases, memberships, documents, conversations, and messages.
- Practice SQL for ownership, membership, document counts, search, and pagination.

Acceptance:

- The entity relationships and constraints are documented and explainable.
- Representative SQL queries return the intended results.
- Index choices have a stated query need.

### Week 6: Prisma and persistence

Learn:

- Prisma schemas, migrations, seeds, relations, transactions, and N+1 queries.

Build:

- Replace the in-memory repository with PostgreSQL and Prisma.
- Add repeatable migrations and development seed data.
- Complete persistent CRUD, search, sorting, pagination, and counts.

Acceptance:

- A new database can be created from migrations and seeds.
- Data survives service restarts.
- Multi-write operations either complete together or roll back.

## Phase 4 — Authentication and authorization

### Week 7: Authentication

Learn:

- Password hashing, cookies, sessions, tokens, CSRF, CORS, and 401 versus 403.

Build:

- Implement registration, login, logout, and current-user endpoints.
- Replace the mock `localStorage` token with the approved server-backed session design.
- Restore the current user after refresh and handle session expiry centrally.

Acceptance:

- Passwords are never stored in plaintext.
- Protected APIs reject unauthenticated requests.
- Login survives refresh and logout invalidates access.

### Week 8: Resource permissions

Learn:

- Role-based access control, ownership, guards, least privilege, and horizontal privilege escalation.
- Parallel Python ramp-up (1/3, ~30 min/day): Python syntax, `list`/`dict`/`set`/`tuple`, functions, comprehensions, and modules.

Build:

- Add owner, editor, and viewer knowledge-base roles.
- Enforce read, upload, delete, and membership actions on the server.
- Reflect permissions in the UI without treating hidden buttons as security.

Acceptance:

- Changing a URL cannot expose another user's private knowledge base.
- Each role's allowed and denied operations have integration coverage.

## Phase 5 — Files and background processing

### Week 9: Upload and object storage

Learn:

- Multipart requests, streams, buffers, MIME validation, content hashes, size limits, and S3-style storage.
- Conceptually understand chunked/resumable uploads (S3 Multipart Upload, file hashing, deduplication) while keeping MVP upload scope focused on streaming document uploads.
- Parallel Python ramp-up (2/3, ~30 min/day): `uv` environment/dependency management, type hints, and `try`/`except` error handling.

Build:

- Stream-upload supported documents to MinIO with MIME, size, and content-hash checks, and store metadata in PostgreSQL.
- Show upload progress, type, size, time, and actionable errors.
- Coordinate object and database deletion safely.

Acceptance:

- Unsupported and oversized files are rejected.
- Failed uploads do not leave valid-looking records.
- Stored files can be retrieved only by authorized users.

### Week 10: Cross-language queues and document state

Learn:

- Background workers, Redis, language-neutral job dispatch (Redis queues or authenticated internal async HTTP triggers), retries, idempotency, backoff, and state machines.
- Parallel Python ramp-up (3/3, ~30 min/day): `async`/`await`, Pydantic schemas, and a minimal FastAPI `/health` endpoint.

Build:

- Queue document parsing after upload through a cross-language contract ready for the Python AI service.
- Track `pending`, `processing`, `ready`, and `failed` states with failure reasons in PostgreSQL.
- Support retry without duplicating derived data.

Acceptance:

- Upload requests return before parsing finishes.
- Interrupted jobs can resume or retry safely.
- The UI exposes current state and a recovery action.

## Phase 6A — Python AI service and RAG pipeline

### Week 11: FastAPI AI service and structure-aware extraction

Learn:

- FastAPI project structure, Pydantic validation, async I/O, structure-aware text extraction (Markdown/headings/tables), cleaning, tokens, chunk size, overlap, and source metadata.

Build:

- Create `ai-service/` with `uv`, FastAPI, and Pydantic; connect it to MinIO and PostgreSQL.
- Extract supported document text with structure-aware chunking and preserve document, page, section, and chunk-index metadata.
- Add a development view for inspecting extracted chunks.

Acceptance:

- Every chunk traces back to an original document location without breaking key headings or tables unnecessarily.
- Reprocessing is idempotent.
- Chunk boundaries are inspected against representative documents.

### Week 12: Embeddings, hybrid retrieval, and Rerank

Learn:

- Embeddings, vector dimensions, cosine similarity, BM25/full-text search, Reciprocal Rank Fusion (RRF), cross-encoder Rerank, Top K, and metadata permission filters.

Build:

- Store embeddings in PostgreSQL with `pgvector` and implement knowledge-base-scoped hybrid retrieval (BM25 + vector -> RRF -> Rerank).
- Add a retrieval debug view showing vector, keyword, and rerank scores with source metadata.
- Create a fixed set of representative retrieval questions and record baseline vs. reranked metrics (Recall@K / MRR).

Acceptance:

- Retrieval never crosses knowledge-base permissions.
- The fixed question set records expected sources and before/after quantitative retrieval metrics.
- Top K and Rerank changes are evaluated with numbers rather than guessed.

### Week 13: Grounded RAG, citations, and baseline evaluation

Learn:

- Context assembly, prompt boundaries, hallucination, prompt injection, structured citations, and separating retrieval evaluation from generation evaluation.

Build:

- Generate grounded answers in `ai-service/` from retrieved context and return structured citations.
- Give an explicit insufficient-evidence response when retrieval is inadequate.
- Evaluate retrieval and generation separately on at least 20 representative questions.

Acceptance:

- Each citation resolves to stored source text.
- Unsupported questions do not produce confident fabricated answers.
- At least 20 representative questions have recorded expected behavior and baseline scores.

## Phase 6B — Python Agent engineering and streaming chat

### Week 14: Hand-rolled Agent core and LLM resilience

Learn:

- Function Calling / Tool Use, Pydantic tool schemas, ReAct loop design, max-step guards, tool error recovery, server-injected authorization context, structured-output retry, and model fallback.

Build:

- Build a unified LLM client layer in `ai-service/` with timeouts, exponential backoff, primary/fallback model switching, and structured-output validation retry.
- Hand-roll a ReAct Agent loop using native LLM SDKs (without heavy orchestration frameworks) and register knowledge-base tools (`search_kb`, `list_documents`, `get_document_summary`).
- Inject verified `userId` and allowed `knowledgeBaseId` on the server side so the model cannot forge scope.

Acceptance:

- The Agent decides whether and how many times to invoke tools to answer multi-part questions.
- Tool failures and step limits converge cleanly without crashing or looping forever.
- Prompt injection attempting cross-KB access is blocked at the tool execution boundary.

### Week 15: LangGraph workflow, memory budget, and human-in-the-loop

Learn:

- Stateful graphs (`StateGraph`), conditional edges, Agentic RAG (query rewrite -> retrieve -> relevance grade -> retry/refuse), short-term memory trimming/summarization, context window budgets, tool-output truncation, and human-in-the-loop (HITL) interrupts.

Build:

- Refactor the Agent into a LangGraph workflow supporting query rewriting, relevance grading, adaptive re-retrieval, and grounded refusal.
- Enforce context budgets (history summarization + oversized tool-output truncation).
- Add HITL confirmation for sensitive or mutating actions before execution.

Acceptance:

- Complex or ambiguous questions trigger query rewriting and secondary retrieval.
- Long conversations stay within configured token budgets without crashing.
- Sensitive actions pause for explicit user approval before executing.

### Week 16: Multi-Agent collaboration and long-term memory

Learn:

- Multi-Agent patterns (Router/Supervisor, Retriever, Verifier/Answerer), latency and token trade-offs (when not to use multi-agent), and cross-session long-term memory extraction and retrieval.

Build:

- Implement a scoped multi-role LangGraph workflow (e.g., Planner/Router -> Retriever -> Citation Verifier) and compare its quality, latency, and token cost against the single-Agent graph.
- Add lightweight cross-session user memory (e.g., preferences or persistent workspace context) scoped strictly per user.

Acceptance:

- Verifier catches unsupported claims or missing citations before returning the final answer.
- Single-Agent vs. Multi-Agent latency, token cost, and accuracy trade-offs are measured and documented.
- Long-term memory is isolated per user and can be inspected or cleared.

### Week 17: MCP tools and full-stack SSE streaming chat

Learn:

- Model Context Protocol (MCP) tool integration, FastAPI SSE event protocols (thinking/tool-call status + text deltas + citations), NestJS authenticated SSE proxying, abort signals, persistence, reconnection, and duplicate submission prevention.

Build:

- Integrate at least one standardized MCP tool into `ai-service/`.
- Stream structured SSE events from FastAPI through NestJS (with session and RBAC checks) to the React chat UI, displaying live tool-call states, streamed answers, and clickable citations.
- Support conversation creation, history persistence, cancellation, regeneration, and refresh recovery.

Acceptance:

- Users see live tool-call progress and can cancel generation without corrupting message state.
- Refresh restores persisted history and citations.
- Network interruption produces a recoverable UI state.

### Week 18: Agent observability (Tracing) and quantitative evaluation (Eval)

Learn:

- End-to-end LLM/Agent Tracing (step inputs/outputs, tool arguments/results, latency, TTFT, token usage, cost), prompt versioning, and automated RAG + Agent evaluation suites.

Build:

- Add structured Tracing (self-hosted Langfuse or persisted trace tables) capturing every Agent step, TTFT, and request cost.
- Build a repeatable Eval script covering retrieval accuracy, tool-selection accuracy, citation faithfulness, refusal accuracy, and prompt-injection resistance.
- Record clear before/after benchmark tables for resume and interview reference.

Acceptance:

- Every chat turn produces an inspectable trace with tool calls, latency, TTFT, and token cost.
- One documented command runs the full Eval suite and outputs quantitative comparison metrics.

## Phase 7 — Quality and delivery

### Week 19: Automated tests and security pass

Learn:

- Unit, integration, and end-to-end test boundaries across TypeScript and Python services, fixtures, test databases, and regression testing.

Build:

- Cover NestJS authentication, RBAC permissions, CRUD, and upload restrictions alongside Python RAG/Agent tool execution, tenant isolation, fallback handling, and citation regressions.
- Add a regression test for each material bug fixed during the phase.

Acceptance:

- Both `server/` and `ai-service/` test suites run through documented commands against isolated test data.
- Critical flows cover both success and denied/failure behavior.

### Week 20: Containers, deployment, and operations

Learn:

- Multi-service Docker images, Compose networking, reverse proxies, TLS, CI, cross-service request IDs, structured logs, health checks, backups, and live demo deployment.

Build:

- Containerize `web`, `server` (NestJS), `ai-service` (FastAPI), PostgreSQL (`pgvector`), Redis, and MinIO.
- Add CI for lint, build, and tests across frontend, Node API, and Python AI service.
- Add cross-service request IDs, health checks, rate limits, backup/restore rehearsal, and an optional live demo deployment.

Acceptance:

- A fresh machine can start the documented full stack with Docker Compose.
- CI verifies every proposed change across TypeScript and Python.
- A backup can be restored in a documented rehearsal.

## Deferred until after the MVP

- Microservices beyond the business API / AI service split, Kubernetes, Kafka, event sourcing, and GraphQL.
- Chunked/resumable multipart upload UI for hundred-MB files unless document size limits grow beyond typical knowledge-base documents.
- Training or fine-tuning a custom language model.
- Replacing `pgvector` before measurements show a need.

