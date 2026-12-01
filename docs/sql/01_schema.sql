-- Knowvia Week 5 schema (from docs/DATA_MODEL.md). No Prisma yet.

CREATE TABLE users (
  id              BIGSERIAL PRIMARY KEY,
  account         TEXT NOT NULL UNIQUE,
  display_name    TEXT NOT NULL,
  email           TEXT UNIQUE,
  password_hash   TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_bases (
  id              BIGSERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  description     TEXT,
  visibility      TEXT NOT NULL CHECK (visibility IN ('public', 'private')),
  owner_id        BIGINT NOT NULL REFERENCES users (id),
  updated_by      BIGINT REFERENCES users (id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  id                 BIGSERIAL PRIMARY KEY,
  user_id            BIGINT NOT NULL REFERENCES users (id),
  knowledge_base_id  BIGINT NOT NULL REFERENCES knowledge_bases (id),
  role               TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, knowledge_base_id)
);

CREATE INDEX memberships_user_id_idx ON memberships (user_id);
CREATE INDEX memberships_knowledge_base_id_idx ON memberships (knowledge_base_id);

CREATE TABLE documents (
  id                 BIGSERIAL PRIMARY KEY,
  file_name          TEXT NOT NULL,
  knowledge_base_id  BIGINT NOT NULL REFERENCES knowledge_bases (id),
  type               TEXT NOT NULL,
  size               BIGINT NOT NULL CHECK (size >= 0),
  status             TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'ready', 'failed')),
  object_key         TEXT NOT NULL,
  created_by         BIGINT NOT NULL REFERENCES users (id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX documents_knowledge_base_id_idx ON documents (knowledge_base_id);

CREATE TABLE conversations (
  id                 BIGSERIAL PRIMARY KEY,
  knowledge_base_id  BIGINT NOT NULL REFERENCES knowledge_bases (id),
  title              TEXT NOT NULL,
  created_by         BIGINT NOT NULL REFERENCES users (id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX conversations_knowledge_base_id_idx ON conversations (knowledge_base_id);

CREATE TABLE messages (
  id               BIGSERIAL PRIMARY KEY,
  conversation_id  BIGINT NOT NULL REFERENCES conversations (id),
  role             TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content          TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_conversation_id_created_at_idx ON messages (conversation_id, created_at);
