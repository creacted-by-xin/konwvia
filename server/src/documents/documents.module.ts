import { Module } from "@nestjs/common";
import { DocumentsController } from "./documents.controller.js";
import { DocumentsServer } from "./documents.server.js";
import { AuthModule } from "../auth/auth.module.js";

@Module({
    controllers:[DocumentsController],
    providers: [DocumentsServer],
    imports:  [AuthModule]
})
export class DocumentModule {}