import { Body, Controller, UseGuards, Get, Post, Param, Patch, Delete, Query, Req } from '@nestjs/common';
import { KnowledgeBasesService } from './knowledge-bases.service.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { z } from 'zod';
import { createKnowledgeBaseSchema, updateKnowledgeBaseSchema, listKnowledgeBasesQuerySchema } from './dto/create-knowledge-base.dto.js';
import type { createKnowledgeBaseDto, updateKnowledgeBaseDto, listKnowledgeBasesQueryDto } from './dto/create-knowledge-base.dto.js';

@Controller('knowledge-bases')
@UseGuards(AuthGuard)
export class KnowledgeBasesController {
    constructor(private readonly knowledgeBasesService: KnowledgeBasesService) { }

    @Get()
    findAll(@Query({ schema: listKnowledgeBasesQuerySchema }) query: listKnowledgeBasesQueryDto) {
        return this.knowledgeBasesService.findAll(query)
    }

    @Post()
    create(@Body({ schema: createKnowledgeBaseSchema }) body: createKnowledgeBaseDto,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.create(body, req.user!.id);
    }

    @Get(':id')
    // schema 通过后 id 已经是 number，类型可写成 id: number，并去掉 Number(id)
    findOne(@Param('id', { schema: z.coerce.number().int().positive() }) id: number) {
        return this.knowledgeBasesService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Body({ schema: updateKnowledgeBaseSchema }) body: updateKnowledgeBaseDto,
        @Req() req: AuthenticatedRequest
    ) {
        return this.knowledgeBasesService.update(id, body, req.user!.id);
    };


    @Delete(':id')
    remove(@Param('id', { schema: z.coerce.number().int().positive() }) id: number) {
        return this.knowledgeBasesService.remove(id);
    }
}
