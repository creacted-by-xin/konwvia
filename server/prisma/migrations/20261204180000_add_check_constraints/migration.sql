ALTER TABLE "knowledge_bases"
  ADD CONSTRAINT "knowledge_bases_visibility_check"
  CHECK (visibility IN ('public', 'private'));

ALTER TABLE "memberships"
  ADD CONSTRAINT "memberships_role_check"
  CHECK (role IN ('owner', 'editor', 'viewer'));

ALTER TABLE "documents"
  ADD CONSTRAINT "documents_size_check"
  CHECK (size >= 0);

ALTER TABLE "documents"
  ADD CONSTRAINT "documents_status_check"
  CHECK (status IN ('pending', 'processing', 'ready', 'failed'));

ALTER TABLE "messages"
  ADD CONSTRAINT "messages_role_check"
  CHECK (role IN ('user', 'assistant'));