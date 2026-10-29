import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

export interface CreateAuditLogParams {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async logAction(params: CreateAuditLogParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: params.actorId,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          metadata: (params.metadata as any) ?? null,
        },
      });
      this.logger.log(`[AUDIT] Action: ${params.action} on ${params.entityType}:${params.entityId} by ${params.actorId || 'SYSTEM'}`);
    } catch (err: any) {
      // Audit failure should be logged aggressively but not break critical user paths
      this.logger.error(`Failed to record audit log: ${err.message}`);
    }
  }

  async getRecentAuditLogs(limit: number = 50) {
    return this.prisma.auditLog.findMany({
      take: Math.min(limit, 100),
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: {
            id: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }
}
