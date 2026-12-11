import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Injectable,
  NotFoundException,
  BadRequestException,
  Module,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role, TaskStatus, TaskPriority, TaskType } from '@prisma/client';

@Injectable()
export class AdminTasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getTasks(params?: { assignedToId?: string; status?: TaskStatus; priority?: TaskPriority }) {
    const where: any = {};
    if (params?.assignedToId) where.assignedToId = params.assignedToId;
    if (params?.status) where.status = params.status;
    if (params?.priority) where.priority = params.priority;

    return this.prisma.adminTask.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, displayName: true, email: true, role: true } },
        createdBy: { select: { id: true, displayName: true, email: true } },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async getAdminsAndStaff() {
    return this.prisma.user.findMany({
      where: {
        role: { in: [Role.ADMIN, Role.MODERATOR, Role.SUPER_ADMIN] },
        accountStatus: 'ACTIVE',
      },
      select: { id: true, displayName: true, email: true, role: true },
      orderBy: { displayName: 'asc' },
    });
  }

  async createTask(creatorId: string, data: {
    title: string;
    description?: string;
    taskType: TaskType;
    priority?: TaskPriority;
    assignedToId?: string;
    relatedRecordId?: string;
    dueDate?: string;
  }) {
    if (!data.title?.trim()) {
      throw new BadRequestException('Task title is required');
    }

    const task = await this.prisma.adminTask.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim() || null,
        taskType: data.taskType,
        priority: data.priority || TaskPriority.MEDIUM,
        status: data.assignedToId ? TaskStatus.ASSIGNED : TaskStatus.UNASSIGNED,
        assignedToId: data.assignedToId || null,
        createdById: creatorId,
        relatedRecordId: data.relatedRecordId || null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      },
      include: {
        assignedTo: { select: { id: true, displayName: true, email: true } },
      },
    });

    await this.auditService.logAction({
      actorId: creatorId,
      action: 'ADMIN_TASK_CREATED',
      entityType: 'ADMIN_TASK',
      entityId: task.id,
      metadata: {
        title: task.title,
        assignedToId: task.assignedToId,
        taskType: task.taskType,
      },
    });

    return task;
  }

  async updateTask(id: string, actorId: string, data: {
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedToId?: string;
    completionNotes?: string;
    dueDate?: string;
  }) {
    const existing = await this.prisma.adminTask.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Task with ID "${id}" was not found`);
    }

    const updated = await this.prisma.adminTask.update({
      where: { id },
      data: {
        ...(data.status && {
          status: data.status,
          completedAt: data.status === TaskStatus.COMPLETED ? new Date() : null,
        }),
        ...(data.priority && { priority: data.priority }),
        ...(data.assignedToId !== undefined && { assignedToId: data.assignedToId || null }),
        ...(data.completionNotes !== undefined && { completionNotes: data.completionNotes }),
        ...(data.dueDate !== undefined && { dueDate: data.dueDate ? new Date(data.dueDate) : null }),
      },
      include: {
        assignedTo: { select: { id: true, displayName: true, email: true } },
      },
    });

    await this.auditService.logAction({
      actorId,
      action: 'ADMIN_TASK_UPDATED',
      entityType: 'ADMIN_TASK',
      entityId: id,
      metadata: {
        previousStatus: existing.status,
        newStatus: updated.status,
        assignedToId: updated.assignedToId,
      },
    });

    return updated;
  }

  async deleteTask(id: string, actorId: string) {
    const existing = await this.prisma.adminTask.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Task with ID "${id}" was not found`);
    }

    await this.prisma.adminTask.delete({ where: { id } });
    await this.auditService.logAction({
      actorId,
      action: 'ADMIN_TASK_DELETED',
      entityType: 'ADMIN_TASK',
      entityId: id,
    });

    return { success: true, message: 'Task deleted successfully' };
  }
}

@ApiTags('Super Admin & Task Management')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Controller('admin/tasks')
export class AdminTasksController {
  constructor(private readonly tasksService: AdminTasksService) {}

  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.MODERATOR)
  @Get()
  @ApiOperation({ summary: 'List assigned tasks for review and workload management' })
  @ApiQuery({ name: 'assignedToId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  async getTasks(
    @Query('assignedToId') assignedToId?: string,
    @Query('status') status?: any,
    @Query('priority') priority?: any,
  ) {
    return this.tasksService.getTasks({ assignedToId, status, priority });
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('staff')
  @ApiOperation({ summary: 'Get list of administrators and moderators for task assignments' })
  async getStaff() {
    return this.tasksService.getAdminsAndStaff();
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create and assign a review task to an administrator' })
  async createTask(
    @CurrentUser('id') creatorId: string,
    @Body() body: any,
  ) {
    return this.tasksService.createTask(creatorId, body);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.MODERATOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Update status, notes, or reassign a task' })
  async updateTask(
    @Param('id') id: string,
    @CurrentUser('id') actorId: string,
    @Body() body: any,
  ) {
    return this.tasksService.updateTask(id, actorId, body);
  }

  @Roles(Role.SUPER_ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a task (Super Admin only)' })
  async deleteTask(
    @Param('id') id: string,
    @CurrentUser('id') actorId: string,
  ) {
    return this.tasksService.deleteTask(id, actorId);
  }
}

@Module({
  controllers: [AdminTasksController],
  providers: [AdminTasksService, PrismaService],
  exports: [AdminTasksService],
})
export class AdminTasksModule {}
