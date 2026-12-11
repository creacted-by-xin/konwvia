import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { KnowledgeBasesModule } from './knowledge-bases/knowledge-bases.module.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { DocumentModule } from './documents/documents.module.js';

@Module({
  imports: [ PrismaModule, KnowledgeBasesModule, AuthModule, DocumentModule ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
