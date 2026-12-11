import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../common/prisma/prisma.service';
import { MessagingGateway } from './messaging.gateway';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { MessagingController } from './messaging.controller';

@Module({
  imports: [AuthModule],
  controllers: [MessagingController],
  providers: [MessagingGateway, ConversationService, MessageService, PrismaService],
  exports: [MessagingGateway, ConversationService, MessageService],
})
export class MessagingModule {}
