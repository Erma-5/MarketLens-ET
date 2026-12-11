import {
  Module,
  Injectable,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createContract(
    userId: string,
    body: {
      supplierId?: string;
      customerId?: string;
      productId: string;
      unitSymbol?: string;
      agreedPrice: number;
      quantity: number;
      terms?: string;
      endDate: string;
    },
  ) {
    const supplierId = body.supplierId || userId;
    const customerId = body.customerId || userId;
    if (!body.productId || !body.agreedPrice || body.agreedPrice <= 0 || !body.quantity || body.quantity <= 0) {
      throw new BadRequestException('Product, positive agreed price, and positive quantity are required.');
    }
    const endDate = new Date(body.endDate);
    if (isNaN(endDate.getTime()) || endDate <= new Date()) {
      throw new BadRequestException('Contract endDate must be a valid future date.');
    }

    const contract = await this.prisma.priceContract.create({
      data: {
        supplierId,
        customerId,
        productId: body.productId,
        unitSymbol: body.unitSymbol || 'kg',
        agreedPrice: body.agreedPrice,
        quantity: body.quantity,
        terms: body.terms?.trim() || null,
        endDate,
        status: 'ACTIVE',
        history: {
          create: {
            previousPrice: null,
            newPrice: body.agreedPrice,
            changedById: userId,
            approvedById: userId,
            reason: 'Initial contract price locked',
          },
        },
      },
      include: { history: true },
    });

    await this.auditService.logAction({
      actorId: userId,
      action: 'PRICE_CONTRACT_CREATED',
      entityType: 'PRICE_CONTRACT',
      entityId: contract.id,
      metadata: { agreedPrice: body.agreedPrice, quantity: body.quantity, productId: body.productId },
    });

    return {
      ...contract,
      agreedPrice: Number(contract.agreedPrice),
      quantity: Number(contract.quantity),
      pendingPrice: contract.pendingPrice ? Number(contract.pendingPrice) : null,
    };
  }

  async getMyContracts(userId: string) {
    const contracts = await this.prisma.priceContract.findMany({
      where: { OR: [{ supplierId: userId }, { customerId: userId }] },
      include: { history: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return contracts.map((c) => ({
      ...c,
      agreedPrice: Number(c.agreedPrice),
      quantity: Number(c.quantity),
      pendingPrice: c.pendingPrice ? Number(c.pendingPrice) : null,
      history: c.history.map((h) => ({
        ...h,
        previousPrice: h.previousPrice ? Number(h.previousPrice) : null,
        newPrice: Number(h.newPrice),
      })),
    }));
  }

  async proposePriceChange(
    contractId: string,
    userId: string,
    body: { newPrice: number; reason?: string },
  ) {
    const contract = await this.prisma.priceContract.findUnique({ where: { id: contractId } });
    if (!contract) throw new NotFoundException('Contract not found.');
    if (contract.supplierId !== userId && contract.customerId !== userId) {
      throw new ForbiddenException('You are not a party to this contract.');
    }
    if (contract.status !== 'ACTIVE') {
      throw new BadRequestException('Only ACTIVE contracts can receive price change proposals.');
    }
    if (!body.newPrice || body.newPrice <= 0) {
      throw new BadRequestException('Proposed price must be greater than zero.');
    }

    const updated = await this.prisma.priceContract.update({
      where: { id: contractId },
      data: {
        pendingPrice: body.newPrice,
        pendingPriceRequestedById: userId,
        pendingPriceReason: body.reason?.trim() || 'Price adjustment proposed',
      },
    });

    await this.auditService.logAction({
      actorId: userId,
      action: 'PRICE_CONTRACT_CHANGE_PROPOSED',
      entityType: 'PRICE_CONTRACT',
      entityId: contractId,
      metadata: { currentPrice: Number(contract.agreedPrice), proposedPrice: body.newPrice },
    });

    return {
      ...updated,
      agreedPrice: Number(updated.agreedPrice),
      quantity: Number(updated.quantity),
      pendingPrice: updated.pendingPrice ? Number(updated.pendingPrice) : null,
    };
  }

  async respondToPriceChange(
    contractId: string,
    userId: string,
    decision: 'ACCEPT' | 'REJECT',
  ) {
    const contract = await this.prisma.priceContract.findUnique({ where: { id: contractId } });
    if (!contract) throw new NotFoundException('Contract not found.');
    if (contract.supplierId !== userId && contract.customerId !== userId) {
      throw new ForbiddenException('You are not a party to this contract.');
    }
    if (!contract.pendingPrice || !contract.pendingPriceRequestedById) {
      throw new BadRequestException('There is no pending price change proposal on this contract.');
    }
    if (contract.pendingPriceRequestedById === userId) {
      throw new ForbiddenException('Mutual agreement requires the other party to accept or reject the proposed price.');
    }

    if (decision === 'ACCEPT') {
      const updated = await this.prisma.priceContract.update({
        where: { id: contractId },
        data: {
          agreedPrice: contract.pendingPrice,
          pendingPrice: null,
          pendingPriceRequestedById: null,
          pendingPriceReason: null,
          history: {
            create: {
              previousPrice: contract.agreedPrice,
              newPrice: contract.pendingPrice,
              changedById: contract.pendingPriceRequestedById,
              approvedById: userId,
              reason: contract.pendingPriceReason || 'Mutually agreed price update',
            },
          },
        },
        include: { history: { orderBy: { createdAt: 'desc' } } },
      });

      await this.auditService.logAction({
        actorId: userId,
        action: 'PRICE_CONTRACT_CHANGE_ACCEPTED',
        entityType: 'PRICE_CONTRACT',
        entityId: contractId,
        metadata: { newPrice: Number(updated.agreedPrice) },
      });

      return {
        ...updated,
        agreedPrice: Number(updated.agreedPrice),
        quantity: Number(updated.quantity),
        pendingPrice: null,
      };
    }

    const rejected = await this.prisma.priceContract.update({
      where: { id: contractId },
      data: {
        pendingPrice: null,
        pendingPriceRequestedById: null,
        pendingPriceReason: null,
      },
    });

    return {
      ...rejected,
      agreedPrice: Number(rejected.agreedPrice),
      quantity: Number(rejected.quantity),
      pendingPrice: null,
    };
  }

  async updateStatus(
    contractId: string,
    userId: string,
    status: 'COMPLETED' | 'TERMINATED' | 'EXPIRED',
  ) {
    const contract = await this.prisma.priceContract.findUnique({ where: { id: contractId } });
    if (!contract) throw new NotFoundException('Contract not found.');
    if (contract.supplierId !== userId && contract.customerId !== userId) {
      throw new ForbiddenException('You are not a party to this contract.');
    }
    const updated = await this.prisma.priceContract.update({
      where: { id: contractId },
      data: { status },
    });
    return {
      ...updated,
      agreedPrice: Number(updated.agreedPrice),
      quantity: Number(updated.quantity),
      pendingPrice: updated.pendingPrice ? Number(updated.pendingPrice) : null,
    };
  }
}

@ApiTags('Contracts')
@ApiBearerAuth()
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a locked-price contract between supplier and customer' })
  createContract(@CurrentUser('id') userId: string, @Body() body: any) {
    return this.contractsService.createContract(userId, body);
  }

  @Get('me')
  @ApiOperation({ summary: 'List current user contracts and price history' })
  getMyContracts(@CurrentUser('id') userId: string) {
    return this.contractsService.getMyContracts(userId);
  }

  @Post(':id/propose-price')
  @ApiOperation({ summary: 'Propose a contract price modification (requires mutual agreement)' })
  proposePrice(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { newPrice: number; reason?: string },
  ) {
    return this.contractsService.proposePriceChange(id, userId, body);
  }

  @Patch(':id/respond-price')
  @ApiOperation({ summary: 'Accept or reject a proposed contract price change' })
  respondPrice(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('decision') decision: 'ACCEPT' | 'REJECT',
  ) {
    return this.contractsService.respondToPriceChange(id, userId, decision);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Complete, expire, or mutually terminate a contract' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('status') status: 'COMPLETED' | 'TERMINATED' | 'EXPIRED',
  ) {
    return this.contractsService.updateStatus(id, userId, status);
  }
}

@Module({
  controllers: [ContractsController],
  providers: [ContractsService, PrismaService],
  exports: [ContractsService],
})
export class ContractsModule {}
