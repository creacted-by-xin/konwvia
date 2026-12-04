import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

async function main() {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.document.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.knowledgeBase.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.createMany({
    data: [
      {
        id: 7n,
        account: "alice",
        displayName: "小明",
        email: "alice@example.com",
        passwordHash: "hash-alice",
      },
      {
        id: 8n,
        account: "bob",
        displayName: "小红",
        email: "bob@example.com",
        passwordHash: "hash-bob",
      },
    ],
  });
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users))`;

  await prisma.knowledgeBase.createMany({
    data: [
      {
        id: 5n,
        name: "产品手册",
        description: "内部手册",
        visibility: "private",
        ownerId: 7n,
        updatedById: 7n,
      },
      {
        id: 6n,
        name: "公开 FAQ",
        visibility: "public",
        ownerId: 8n,
        updatedById: 8n,
      },
    ],
  });
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('knowledge_bases', 'id'), (SELECT MAX(id) FROM knowledge_bases))`;

  await prisma.membership.createMany({
    data: [
      { userId: 7n, knowledgeBaseId: 5n, role: "owner" },
      { userId: 8n, knowledgeBaseId: 5n, role: "viewer" },
      { userId: 7n, knowledgeBaseId: 6n, role: "editor" },
      { userId: 8n, knowledgeBaseId: 6n, role: "owner" },
    ],
  });

  const docs = "abcdefghijkl".split("").map((letter, index) => ({
    fileName: `${letter}.pdf`,
    knowledgeBaseId: 5n,
    type: "application/pdf",
    size: BigInt((index + 1) * 1000),
    status: letter === "c" ? "pending" : letter === "e" ? "failed" : "ready",
    objectKey: `kb/5/${letter}.pdf`,
    createdById: letter === "c" ? 8n : 7n,
    createdAt: new Date(`2026-11-${String(index + 1).padStart(2, "0")}T10:00:00Z`),
  }));
  docs.push({
    fileName: "faq.pdf",
    knowledgeBaseId: 6n,
    type: "application/pdf",
    size: 500n,
    status: "ready",
    objectKey: "kb/6/faq.pdf",
    createdById: 8n,
    createdAt: new Date("2026-11-01T10:00:00Z"),
  });
  await prisma.document.createMany({ data: docs });

  await prisma.conversation.create({
    data: {
      id: 42n,
      knowledgeBaseId: 5n,
      title: "退货政策",
      createdById: 7n,
    },
  });
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('conversations', 'id'), (SELECT MAX(id) FROM conversations))`;

  await prisma.message.createMany({
    data: [
      {
        conversationId: 42n,
        role: "user",
        content: "怎么退货？",
        createdAt: new Date("2026-11-20T10:00:00Z"),
      },
      {
        conversationId: 42n,
        role: "assistant",
        content: "请参考手册第 3 节。",
        createdAt: new Date("2026-11-20T10:00:05Z"),
      },
      {
        conversationId: 42n,
        role: "user",
        content: "运费谁出？",
        createdAt: new Date("2026-11-20T10:01:00Z"),
      },
      {
        conversationId: 42n,
        role: "assistant",
        content: "质量问题由商家承担。",
        createdAt: new Date("2026-11-20T10:01:10Z"),
      },
    ],
  });
}

main()
  .finally(() => prisma.$disconnect());