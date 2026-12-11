import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { REQUIRE_SUBSCRIPTION_KEY } from '../decorators/require-subscription.decorator';
import { Role, SubscriptionStatus } from '@prisma/client';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isRequired = this.reflector.getAllAndOverride<boolean>(REQUIRE_SUBSCRIPTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!isRequired) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication is required to verify subscription access');
    }

    // Admins and Moderators have full operational system access
    if (user.role === Role.ADMIN || user.role === Role.MODERATOR) {
      return true;
    }

    // Check for an active, unexpired subscription
    const activeSub = await this.prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!activeSub) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'SubscriptionRequired',
        message: 'An active MarketLens ET premium subscription is required to access protected market intelligence. Please subscribe to unlock full access.',
        requiredPlan: {
          name: 'MarketLens ET Premium Access',
          price: 200,
          currency: 'ETB',
        },
      });
    }

    // Attach verified subscription details to request object
    request.activeSubscription = activeSub;
    return true;
  }
}

