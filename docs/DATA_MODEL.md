# Knowvia data model (Week 5 draft)

Status: Core tables accepted with user (2026-11-30): `users`, `knowledge_bases`, `memberships`, `documents`, `conversations`, `messages`.  
Prisma is not installed yet; this document is the contract before persistence work in Week 6.

## Relationship sketch

```text
users 1 ──◄── N memberships N ──► 1 knowledge_bases
                │                       │
                │                       ├── documents
                │                       │     (object_key → object storage;
                │                       │      file bytes are NOT in Postgres)
                │                       │
                │                       └── conversations 1 ──► N messages
                │                             │
                └── (conversations.created_by, documents.created_by → users.id)

permissions: memberships.role (owner | editor | viewer)
message speaker: messages.role (user | assistant | …)  ← not the same as membership role
```

## `users`

Login identifier: `account` (not email-as-login).

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Stable identity | PK |
| `account` | Login name | NOT NULL, UNIQUE |
| `display_name` | UI display name | NOT NULL |
| `email` | Contact / recovery | NULL allowed for now; UNIQUE when present |
| `password_hash` | Password hash only | NOT NULL |
| `created_at` | Created time | NOT NULL |
| `updated_at` | Updated time | NOT NULL |

## `knowledge_bases`

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Stable identity | PK |
| `name` | Knowledge-base name | NOT NULL |
| `description` | Optional description | NULL |
| `visibility` | `public` / `private` | NOT NULL |
| `owner_id` | Creator | NOT NULL, FK → `users.id` |
| `updated_by` | Last editor | NULL, FK → `users.id` |
| `created_at` | Created time | NOT NULL |
| `updated_at` | Updated time | NOT NULL |

Notes:

- `owner_id` is a single creator shortcut. It cannot store multiple members.
- Access control lists and roles live in `memberships`.

## `memberships`

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Row identity | PK |
| `user_id` | Member | NOT NULL, FK → `users.id` |
| `knowledge_base_id` | Knowledge base | NOT NULL, FK → `knowledge_bases.id` |
| `role` | `owner` / `editor` / `viewer` | NOT NULL |
| `created_at` | Joined time | NOT NULL |
| `updated_at` | Role/row update time | NOT NULL |

Table rules:

- `UNIQUE (user_id, knowledge_base_id)` — one membership row per user per knowledge base.
- Role changes use `UPDATE` on `role`, never a second `INSERT` for the same pair.
- Do not store `owner_name` or free-text `desc` on this table; join `users` for display names.

Suggested indexes (query-driven):

- `memberships(user_id)` — list knowledge bases for a user
- `memberships(knowledge_base_id)` — list members of a knowledge base
- The unique constraint already supports lookup of one user's row in one knowledge base

## `documents`

Metadata only. File bytes live in object storage (MinIO locally later); Postgres stores the locker key.

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Stable identity | PK |
| `file_name` | Original file name | NOT NULL |
| `knowledge_base_id` | Owning knowledge base | NOT NULL, FK → `knowledge_bases.id` |
| `type` | MIME or file kind | NOT NULL |
| `size` | Size in bytes | NOT NULL |
| `status` | `pending` / `processing` / `ready` / `failed` | NOT NULL |
| `object_key` | Key in object storage (not a local disk path) | NOT NULL |
| `created_by` | Uploader | NOT NULL, FK → `users.id` |
| `created_at` | Created time | NOT NULL |
| `updated_at` | Updated time (e.g. status changes) | NOT NULL |

Suggested indexes:

- `documents(knowledge_base_id)` — list documents for one knowledge base (`WHERE knowledge_base_id = ?`)

## `conversations`

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Stable identity | PK |
| `knowledge_base_id` | Owning knowledge base | NOT NULL, FK → `knowledge_bases.id` |
| `title` | Conversation title | NOT NULL |
| `created_by` | User who started the chat | NOT NULL, FK → `users.id` |
| `created_at` | Created time | NOT NULL |

Suggested indexes:

- `conversations(knowledge_base_id)` — list conversations in a knowledge base
- `conversations(created_by)` — optional; list a user's conversations

## `messages`

Belongs to a conversation. Knowledge-base scope is via `conversation → knowledge_base` (no direct `knowledge_base_id` on messages).

| Column | Purpose | Constraints |
| --- | --- | --- |
| `id` | Stable identity | PK |
| `conversation_id` | Parent conversation | NOT NULL, FK → `conversations.id` |
| `role` | Speaker: `user` / `assistant` (not membership role) | NOT NULL |
| `content` | Message body text | NOT NULL |
| `created_at` | Created time | NOT NULL |

Notes:

- Do **not** add `UNIQUE (knowledge_base_id, conversation_id)` — a conversation has many messages.
- `conversations.created_by` answers who opened the chat; `messages.role` answers who said each bubble.
- Column name is `content`, not `context` (avoids confusion with RAG retrieval context).

Suggested indexes:

- `messages(conversation_id, created_at)` — restore one chat's bubbles in order (`WHERE conversation_id = ? ORDER BY created_at`)

## Create flow (needs a transaction in Week 6)

Creating a knowledge base writes two rows that must succeed together:

1. `INSERT` into `knowledge_bases` (with `owner_id`)
2. `INSERT` into `memberships` with `role = owner` for the same user and knowledge base

## UI note — member role assignment

Member pages load `memberships` **JOIN** `users`:

- Display name ← `users.display_name`
- Role ← `memberships.role`

Changing a role updates `memberships.role` for that `(user_id, knowledge_base_id)`.

## Week 5 SQL scripts

Executable scripts (schema, seed, representative queries):

- `docs/sql/01_schema.sql`
- `docs/sql/02_seed.sql`
- `docs/sql/03_queries.sql`
- Run notes: `docs/sql/README.md`

Observed on 2026-12-01 against Docker Compose service `db` (`postgres:16-alpine`): S1 returned 产品手册 + 公开 FAQ; S2 `doc_count=12`; S3 four messages for conversation 42 in time order; S4 page-2 `LIMIT 10 OFFSET 10` returned `b.pdf` then `a.pdf`.
