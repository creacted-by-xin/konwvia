import { Body, Controller, UseGuards, Get, Post, Param, Patch, Put, Delete, Query, Req } from '@nestjs/common';
import { KnowledgeBasesService } from './knowledge-bases.service.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { z } from 'zod';
import { createKnowledgeBaseSchema, updateKnowledgeBaseSchema, listKnowledgeBasesQuerySchema } from './dto/knowledge-base.dto.js';
import type { createKnowledgeBaseDto, updateKnowledgeBaseDto, listKnowledgeBasesQueryDto } from './dto/knowledge-base.dto.js';
import { listMemberSchema, addMemberSchema, updateMemberSchema } from './dto/member.dto.js';
import type { addMemberDto, updateMemberDto, listMemberDto } from './dto/member.dto.js';

@Controller('knowledge-bases')
@UseGuards(AuthGuard)
export class KnowledgeBasesController {
    constructor(private readonly knowledgeBasesService: KnowledgeBasesService) { }

    @Get()
    findAll(@Query({ schema: listKnowledgeBasesQuerySchema }) query: listKnowledgeBasesQueryDto,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.findAll(query, req.user!.id)
    }

    @Post()
    create(@Body({ schema: createKnowledgeBaseSchema }) body: createKnowledgeBaseDto,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.create(body, req.user!.id);
    }

    @Get(':id')
    // schema 通过后 id 已经是 number，类型可写成 id: number，并去掉 Number(id)
    findOne(@Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.findOne(id, req.user!.id);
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
    remove(@Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.remove(id, req.user!.id);
    };


    @Get(':id/members')
    listMembers(
        @Query({ schema: listMemberSchema }) query: listMemberDto,
        @Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest) {
        return this.knowledgeBasesService.listMembers(query, id, req.user!.id);
    };

    @Post(':id/members')
    addMember(@Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest,
        @Body({schema: addMemberSchema}) data: addMemberDto) {
        return this.knowledgeBasesService.addMember(id, req.user!.id, data);
    };

    @Patch(':id/members/:memberUserId')
    updateMemberRole(
        @Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest,
        @Param('memberUserId', { schema: z.coerce.number().int().positive() }) memberUserId: number,
        @Body({schema: updateMemberSchema}) date: updateMemberDto
    ) {
        return this.knowledgeBasesService.updateMemberRole(id, req.user!.id, memberUserId, date);
    };

    @Delete(':id/members/:memberUserId')
    removeMember(
        @Param('id', { schema: z.coerce.number().int().positive() }) id: number,
        @Req() req: AuthenticatedRequest,
        @Param('memberUserId', { schema: z.coerce.number().int().positive() }) memberUserId: number,
    ) {
        return this.knowledgeBasesService.removeMember(id, req.user!.id, memberUserId);
    };

}
