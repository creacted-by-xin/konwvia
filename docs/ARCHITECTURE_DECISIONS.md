# Knowvia architecture decisions

This log records durable choices that affect future implementation. `Accepted` decisions govern current work. `Planned` decisions express the approved roadmap direction but are not evidence that the technology has been installed or implemented. When a decision changes, add a superseding entry instead of rewriting history.

## ADR-001 — Use TypeScript across the MVP

- Status: Superseded in part by ADR-011 (2026-12-15)
- Date: 2026-11-01

### Decision

Use TypeScript for the React frontend and the initial Node.js backend. Add another backend language only when a measured requirement, such as unsupported document processing, justifies the operational and learning cost.

### Rationale

One language keeps the early learning loop focused on HTTP, data modeling, security, queues, and retrieval instead of syntax and tooling duplication.

## ADR-002 — Separate client UI state from server state

- Status: Planned
- Date: 2026-11-01

### Decision

Keep Zustand for local UI concerns such as workspace tabs. Introduce TanStack Query for knowledge bases, documents, users, conversations, and other server-owned data.

### Rationale

Server data needs caching, invalidation, loading, failure, and refetch behavior. Treating it as ordinary client state would recreate those concerns manually.

## ADR-003 — Use a structured Node.js backend

- Status: Accepted
- Date: 2026-11-01
- Accepted in practice: 2026-11-20 (Week 3 start)

### Decision

Build the initial API with Node.js, TypeScript, and NestJS. Keep controllers responsible for transport, services responsible for application behavior, and persistence behind repository or data-access boundaries. Place the API in a sibling package (for example `server/`) rather than mixing it into the Vite frontend root.

### Rationale

Knowvia will contain authentication, permissions, uploads, workers, and AI orchestration. Explicit modules and dependency boundaries provide a useful learning structure as those concerns grow.

## ADR-004 — Use PostgreSQL as the primary database

- Status: Planned
- Date: 2026-11-01

### Decision

Use PostgreSQL with Prisma for relational persistence and migrations. Use the pgvector extension for the first vector-retrieval implementation.

### Rationale

Users, memberships, knowledge bases, documents, and conversations are relational. Keeping metadata and initial vectors in one database reduces operational complexity until measurements justify a separate vector database.

## ADR-005 — Store files outside the relational database

- Status: Planned
- Date: 2026-11-01

### Decision

Store uploaded file bytes in S3-compatible object storage, using MinIO for local development. Store metadata, ownership, status, and object keys in PostgreSQL.

### Rationale

Object storage is designed for large binary objects, while PostgreSQL remains the authority for application relationships and permissions.

## ADR-006 — Process documents asynchronously

- Status: Superseded in part by ADR-012 (2026-12-15)
- Date: 2026-11-01

### Decision

Use Redis and BullMQ for parsing, chunking, and embedding jobs. Model document processing with explicit `pending`, `processing`, `ready`, and `failed` states and make jobs idempotent.

### Rationale

Document processing can outlive an HTTP request and can fail transiently. A queue supports retries, recovery, and visible progress without blocking uploads.

## ADR-007 — Use server-backed browser authentication

- Status: Accepted
- Date: 2026-11-01
- Accepted in practice: 2026-12-10 (Week 7)

### Decision

Replace the current mock `localStorage` token with server-backed authentication using an HttpOnly cookie design. Select the precise session or access/refresh implementation during the authentication phase and record it as a follow-up decision.

### Rationale

The current token is only a UI prototype. Browser authentication must prevent JavaScript from directly reading long-lived credentials and must support server-enforced invalidation and authorization.

## ADR-010 — Use PostgreSQL-backed sessions with an HttpOnly SameSite=Lax cookie

- Status: Accepted
- Date: 2026-12-10

### Decision

Implement ADR-007 using a PostgreSQL `sessions` table keyed by a 32-byte cryptographically random hex `id` (`knowvia_sid` cookie, `HttpOnly`, `SameSite=Lax`, `Path=/`, 7-day `Max-Age`, `Secure` in production), paired with `bcryptjs` password hashing and a NestJS `AuthGuard`.

### Rationale

Database-backed sessions support immediate server-side logout/revocation without adding JWT refresh-token rotation or Redis complexity during Week 7. Because session lookup is encapsulated in the auth service, migrating session storage to Redis later requires no frontend or controller changes.

## ADR-008 — Stream model answers with Server-Sent Events

- Status: Planned
- Date: 2026-11-01

### Decision

Use Server-Sent Events for the first streaming chat implementation. Reconsider WebSocket only if the product later needs persistent bidirectional realtime behavior that SSE cannot serve cleanly.

### Rationale

The initial chat flow primarily streams server output to one browser request. SSE meets that need with a smaller protocol and state-management surface.

## ADR-009 — Learn the RAG pipeline before adopting a large orchestration framework

- Status: Extended by ADR-013 (2026-12-15)
- Date: 2026-11-01

### Decision

Implement extraction, chunking, embedding, retrieval, context assembly, generation, and citations with direct libraries and model SDKs first. Adopt a larger RAG framework only after the team can identify a concrete reduction in complexity.

### Rationale

Direct implementation makes retrieval quality, data boundaries, citations, and failure modes observable. Early framework abstraction would hide the concepts this project is intended to teach.

## ADR-011 — Split business API (NestJS/TypeScript) and AI/Agent service (Python/FastAPI)

- Status: Planned
- Date: 2026-12-15
- Supersedes: ADR-001 (for Phase 6+ AI and Agent workloads)

### Decision

Keep React and NestJS (`server/`, TypeScript) as the business application for authentication, RBAC permissions, knowledge-base/document/conversation CRUD, MinIO uploads, and authenticated SSE proxying. Introduce a dedicated Python service (`ai-service/`, managed with `uv`, FastAPI, and Pydantic) starting in Week 11 for document extraction/chunking, embeddings, pgvector retrieval/reranking, Agent orchestration, streaming generation, tracing, and evaluation. Enforce all external authentication and resource authorization in NestJS and pass only verified `userId`, `knowledgeBaseId`, and `objectKey` scope to `ai-service/`.

### Rationale

Splitting business concerns (TypeScript/NestJS) from AI/Agent workloads (Python/FastAPI) matches common production architectures and mainstream AI/Agent engineering job requirements while preserving all Phase 1–5 TypeScript investments and keeping authorization boundaries centralized.

## ADR-012 — Use cross-language async job dispatch between NestJS and Python AI service

- Status: Planned
- Date: 2026-12-15
- Supersedes: ADR-006 (BullMQ-only Node worker assumption)

### Decision

Keep document processing state transitions (`pending`, `processing`, `ready`, `failed`) and idempotent retry semantics managed by NestJS and PostgreSQL, but dispatch parsing and indexing jobs across the Node/Python boundary using a language-neutral Redis queue or authenticated internal async HTTP trigger/callback contract rather than a Node-only BullMQ worker.

### Rationale

Because extraction, chunking, and embedding execute inside `ai-service/` (Python), a language-neutral dispatch boundary avoids duplicating document-processing pipelines across two runtimes.

## ADR-013 — Hand-roll the core Agent loop before introducing LangGraph and MCP

- Status: Planned
- Date: 2026-12-15
- Extends: ADR-009

### Decision

Build the first Agent loop directly with native Python LLM SDKs, Pydantic tool schemas, server-injected permission context, structured-output retry, and model fallback (Week 14). Adopt LangGraph (Week 15–16) for stateful Agentic RAG, multi-agent coordination, memory budgets, and human-in-the-loop workflows, and integrate MCP (Week 17) plus Tracing and quantitative Eval (Week 18).

### Rationale

Writing the raw ReAct loop first ensures tool calling, error recovery, loop limits, and permission boundaries are understood from first principles before introducing stateful graph orchestration and standard tool protocols.

