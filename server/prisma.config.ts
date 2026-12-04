// 会执行 dotenv 这个包：从当前命令所在目录读取名为 .env 的文本，把每一行放进 process.env
// .env 的内容是 名字=值，不是 TypeScript 模块，不能写 import "./.env"
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
    // 告诉命令行模型文件在 prisma/schema.prisma
    schema: "prisma/schema.prisma",
    // 告诉它迁移 SQL 写到 prisma/migrations。
    migrations: {
        path: "prisma/migrations",
        seed: "tsx prisma/seed.ts",
    },
    // env("DATABASE_URL") 取出连接串。真正连哪一台库，由这一行决定。
    datasource: {
        url: env("DATABASE_URL"),
    },
})