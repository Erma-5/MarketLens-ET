import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new ForbiddenException('Access denied: Authentication required for this action');
    }

    // Role hierarchy: SUPER_ADMIN satisfies all; ADMIN satisfies MODERATOR & USER; MODERATOR satisfies USER
    const userRole: Role = user.role;
    const hasRole = requiredRoles.some((role) => {
      if (userRole === Role.SUPER_ADMIN) return true;
      if (userRole === Role.ADMIN && role !== Role.SUPER_ADMIN) return true;
      if (userRole === Role.MODERATOR && role !== Role.ADMIN && role !== Role.SUPER_ADMIN) return true;
      if (userRole === Role.VENDOR && role === Role.USER) return true; // Vendor is also a registered user
      return userRole === role;
    });

    if (!hasRole) {
      throw new ForbiddenException(
        `Insufficient privileges. Required role: ${requiredRoles.join(' or ')}`,
      );
    }

    return true;
  }
}
