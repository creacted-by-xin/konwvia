import { Controller, UseGuards, Get, Param, Body, Delete, Query } from "@nestjs/common";
import { number, z } from 'zod';
import { AuthGuard } from "../auth/auth.guard.js";
import { DocumentsServer } from "./documents.server.js";
import { listDocumentsQuerySchema } from "./dto/documents.dto.js";
import type { listDocumentsQueryDto } from "./dto/documents.dto.js";

@Controller('knowledge-bases/:kbId/documents')
@UseGuards(AuthGuard)
export class DocumentsController {
    constructor(private readonly DocumentsServer: DocumentsServer) {}
    @Get()
    findAll(
        @Param('kbId', {schema: z.coerce.number().int().positive()}) kbId: number,
        @Query({schema: listDocumentsQuerySchema}) query: listDocumentsQueryDto) {
        return this.DocumentsServer.findAll(kbId, query)
    }

    @Delete(':dcId')
    remove(
        @Param('dcId', {schema: z.coerce.number().int().positive()}) dcId: number) {
        return this.DocumentsServer.remove(dcId)
    }

    
}