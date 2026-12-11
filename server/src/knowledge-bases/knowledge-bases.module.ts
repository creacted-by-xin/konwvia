import { Module } from '@nestjs/common';
import { KnowledgeBasesController } from './knowledge-bases.controller.js';
import { KnowledgeBasesService } from './knowledge-bases.service.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [KnowledgeBasesController],
  providers: [KnowledgeBasesService],
  imports:  [AuthModule]
})
export class KnowledgeBasesModule {}
