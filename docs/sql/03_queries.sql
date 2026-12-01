-- Week 5 representative queries. Expected results assume 02_seed.sql.

-- S1: knowledge bases user 7 can access (via memberships)
SELECT kb.name
FROM knowledge_bases kb
JOIN memberships ms ON ms.knowledge_base_id = kb.id
WHERE ms.user_id = 7
ORDER BY kb.name;
-- expected: 产品手册, 公开 FAQ

-- S2: document count for knowledge base 5
SELECT COUNT(*) AS doc_count
FROM documents
WHERE knowledge_base_id = 5;
-- expected: 12

-- S3: all messages in conversation 42, oldest first
SELECT role, content, created_at
FROM messages
WHERE conversation_id = 42
ORDER BY created_at ASC;
-- expected: 4 rows, user/assistant alternating

-- S4: KB 5 documents, page 2, pageSize 10, newest created_at first
SELECT file_name, created_at
FROM documents
WHERE knowledge_base_id = 5
ORDER BY created_at DESC
LIMIT 10 OFFSET 10;
-- expected: 2 rows (l.pdf page1 has 10 newest; page2 has a.pdf, b.pdf — verify by names)
-- With 12 docs ordered DESC: page1 = l..c (10 rows), page2 = b.pdf, a.pdf

-- Constraint check (optional): duplicate membership must fail
-- INSERT INTO memberships (user_id, knowledge_base_id, role) VALUES (7, 5, 'editor');
