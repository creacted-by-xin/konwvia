-- Deterministic seed for Week 5 representative queries.

INSERT INTO users (id, account, display_name, email, password_hash)
VALUES
  (7, 'alice', '小明', 'alice@example.com', 'hash-alice'),
  (8, 'bob', '小红', 'bob@example.com', 'hash-bob');

-- Keep serial sequences in sync after explicit ids.
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));

INSERT INTO knowledge_bases (id, name, description, visibility, owner_id, updated_by)
VALUES
  (5, '产品手册', '内部手册', 'private', 7, 7),
  (6, '公开 FAQ', NULL, 'public', 8, 8);

SELECT setval(pg_get_serial_sequence('knowledge_bases', 'id'), (SELECT MAX(id) FROM knowledge_bases));

INSERT INTO memberships (user_id, knowledge_base_id, role)
VALUES
  (7, 5, 'owner'),
  (8, 5, 'viewer'),
  (7, 6, 'editor'),
  (8, 6, 'owner');

INSERT INTO documents (file_name, knowledge_base_id, type, size, status, object_key, created_by, created_at)
VALUES
  ('a.pdf', 5, 'application/pdf', 1000, 'ready', 'kb/5/a.pdf', 7, '2026-11-01T10:00:00Z'),
  ('b.pdf', 5, 'application/pdf', 2000, 'ready', 'kb/5/b.pdf', 7, '2026-11-02T10:00:00Z'),
  ('c.pdf', 5, 'application/pdf', 3000, 'pending', 'kb/5/c.pdf', 8, '2026-11-03T10:00:00Z'),
  ('d.pdf', 5, 'application/pdf', 4000, 'ready', 'kb/5/d.pdf', 7, '2026-11-04T10:00:00Z'),
  ('e.pdf', 5, 'application/pdf', 5000, 'failed', 'kb/5/e.pdf', 7, '2026-11-05T10:00:00Z'),
  ('f.pdf', 5, 'application/pdf', 6000, 'ready', 'kb/5/f.pdf', 7, '2026-11-06T10:00:00Z'),
  ('g.pdf', 5, 'application/pdf', 7000, 'ready', 'kb/5/g.pdf', 7, '2026-11-07T10:00:00Z'),
  ('h.pdf', 5, 'application/pdf', 8000, 'ready', 'kb/5/h.pdf', 7, '2026-11-08T10:00:00Z'),
  ('i.pdf', 5, 'application/pdf', 9000, 'ready', 'kb/5/i.pdf', 7, '2026-11-09T10:00:00Z'),
  ('j.pdf', 5, 'application/pdf', 10000, 'ready', 'kb/5/j.pdf', 7, '2026-11-10T10:00:00Z'),
  ('k.pdf', 5, 'application/pdf', 11000, 'ready', 'kb/5/k.pdf', 7, '2026-11-11T10:00:00Z'),
  ('l.pdf', 5, 'application/pdf', 12000, 'ready', 'kb/5/l.pdf', 7, '2026-11-12T10:00:00Z'),
  ('faq.pdf', 6, 'application/pdf', 500, 'ready', 'kb/6/faq.pdf', 8, '2026-11-01T10:00:00Z');

INSERT INTO conversations (id, knowledge_base_id, title, created_by)
VALUES (42, 5, '退货政策', 7);

SELECT setval(pg_get_serial_sequence('conversations', 'id'), (SELECT MAX(id) FROM conversations));

INSERT INTO messages (conversation_id, role, content, created_at)
VALUES
  (42, 'user', '怎么退货？', '2026-11-20T10:00:00Z'),
  (42, 'assistant', '请参考手册第 3 节。', '2026-11-20T10:00:05Z'),
  (42, 'user', '运费谁出？', '2026-11-20T10:01:00Z'),
  (42, 'assistant', '质量问题由商家承担。', '2026-11-20T10:01:10Z');
