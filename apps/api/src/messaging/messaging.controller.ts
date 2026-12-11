import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { diskStorage } from 'multer';
import { Role } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../common/prisma/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import {
  CreateConversationDto,
  SendMessageDto,
  ReportMessageDto,
  BlockUserDto,
} from './dto/messaging.dto';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads', 'messaging');
const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.doc',
  '.docx',
  '.txt',
]);
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
}

@ApiTags('Direct Messaging')
@ApiBearerAuth()
@Controller('messaging')
export class MessagingController {
  constructor(
    private readonly conversationService: ConversationService,
    private readonly messageService: MessageService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('conversations')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create or retrieve an authorized conversation' })
  async createConversation(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateConversationDto,
  ) {
    const conv = await this.conversationService.createOrGetConversation(userId, dto);
    if (dto.initialMessage && dto.initialMessage.trim()) {
      await this.messageService.sendMessage(conv.id, userId, {
        content: dto.initialMessage,
      });
    }
    return conv;
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List authenticated user conversations' })
  async listConversations(
    @CurrentUser('id') userId: string,
    @Query('search') search?: string,
    @Query('includeArchived') includeArchived?: string,
  ) {
    return this.conversationService.listConversations(userId, {
      search,
      includeArchived: includeArchived === 'true',
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get total unread message count for current user' })
  async getUnreadCount(@CurrentUser('id') userId: string) {
    return this.conversationService.getTotalUnreadCount(userId);
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Get conversation details with product/demand context' })
  async getConversation(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.conversationService.getConversationDetails(id, user.id, user.role);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Retrieve paginated messages for a conversation' })
  async getMessages(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ) {
    return this.messageService.getMessages(id, user.id, {
      cursor,
      limit: limit ? Number(limit) : 30,
      userRole: user.role,
    });
  }

  @Post('conversations/:id/messages')
  @Throttle({ default: { limit: 40, ttl: 60000 } })
  @ApiOperation({ summary: 'Send a message in a conversation' })
  async sendMessage(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.messageService.sendMessage(id, userId, dto);
  }

  @Patch('conversations/:id/read')
  @ApiOperation({ summary: 'Mark conversation messages as read' })
  async markAsRead(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.messageService.markAsRead(id, userId);
  }

  @Patch('conversations/:id/archive')
  @ApiOperation({ summary: 'Archive or unarchive a conversation' })
  async archiveConversation(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('archive') archive = true,
  ) {
    return this.conversationService.archiveConversation(id, userId, Boolean(archive));
  }

  @Post('messages/:id/report')
  @ApiOperation({ summary: 'Report an inappropriate message' })
  async reportMessage(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ReportMessageDto,
  ) {
    return this.messageService.reportMessage(id, userId, dto.reason);
  }

  @Delete('messages/:id')
  @ApiOperation({ summary: 'Soft-delete own message' })
  async deleteMessage(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.messageService.deleteMessage(id, userId);
  }

  @Post('blocks')
  @ApiOperation({ summary: 'Block a user from messaging you' })
  async blockUser(@CurrentUser('id') userId: string, @Body() dto: BlockUserDto) {
    return this.conversationService.blockUser(userId, dto.blockedUserId, dto.reason);
  }

  @Delete('blocks/:blockedUserId')
  @ApiOperation({ summary: 'Unblock a previously blocked user' })
  async unblockUser(
    @CurrentUser('id') userId: string,
    @Param('blockedUserId') blockedUserId: string,
  ) {
    return this.conversationService.unblockUser(userId, blockedUserId);
  }

  @Get('blocks')
  @ApiOperation({ summary: 'List users blocked by current user' })
  async getBlockedUsers(@CurrentUser('id') userId: string) {
    return this.conversationService.getBlockedUsers(userId);
  }

  @Post('attachments')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          ensureUploadDir();
          cb(null, UPLOAD_ROOT);
        },
        filename: (_req, file, cb) => {
          const safeBase = path.basename(file.originalname || 'file');
          const ext = path.extname(safeBase).toLowerCase();
          if (!ALLOWED_EXTENSIONS.has(ext)) {
            return cb(new BadRequestException(`Unsupported file extension: ${ext}`), '');
          }
          cb(null, `${crypto.randomUUID()}${ext}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
      fileFilter: (_req, file, cb) => {
        const ext = path.extname(path.basename(file.originalname || '')).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
          return cb(
            new BadRequestException('Only PDF, PNG, JPG, WEBP, DOC, DOCX, and TXT files under 5MB are allowed.'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({ summary: 'Upload a permitted messaging or contract attachment (max 5MB)' })
  async uploadAttachment(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    await this.conversationService.assertNotSuspended(userId);
    if (!file) {
      throw new BadRequestException('No attachment file was uploaded.');
    }

    return {
      attachmentUrl: `/api/v1/messaging/attachments/${file.filename}`,
      attachmentName: path.basename(file.originalname),
      attachmentMimeType: file.mimetype,
      attachmentSize: file.size,
    };
  }

  @Get('attachments/:filename')
  @ApiOperation({ summary: 'Download an authorized messaging attachment' })
  async downloadAttachment(
    @Param('filename') filename: string,
    @CurrentUser() user: { id: string; role: Role },
    @Res() res: Response,
  ) {
    const safeFilename = path.basename(filename);
    if (safeFilename !== filename || safeFilename.includes('..')) {
      throw new BadRequestException('Invalid attachment filename.');
    }

    const resolved = path.resolve(UPLOAD_ROOT, safeFilename);
    if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
      throw new ForbiddenException('Access denied.');
    }

    if (!fs.existsSync(resolved)) {
      throw new NotFoundException('Attachment not found.');
    }

    const isStaff =
      user.role === Role.ADMIN || user.role === Role.SUPER_ADMIN || user.role === Role.MODERATOR;

    if (!isStaff) {
      const targetUrl = `/api/v1/messaging/attachments/${safeFilename}`;
      const authorizedMessage = await this.prisma.message.findFirst({
        where: {
          attachmentUrl: targetUrl,
          conversation: { participants: { some: { userId: user.id } } },
        },
        select: { id: true },
      });

      const authorizedOffer = await this.prisma.purchaseOffer.findFirst({
        where: {
          OR: [{ supportingDocUrl: targetUrl }, { contractDocUrl: targetUrl }],
          conversation: { participants: { some: { userId: user.id } } },
        },
        select: { id: true },
      });

      if (!authorizedMessage && !authorizedOffer) {
        throw new ForbiddenException('You are not authorized to access this attachment.');
      }
    }

    return res.sendFile(resolved);
  }
}
