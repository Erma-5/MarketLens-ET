import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Role } from '@prisma/client';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const createMockContext = (userRole?: Role): ExecutionContext => {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: userRole ? { id: 'u1', role: userRole } : null,
        }),
      }),
    } as unknown as ExecutionContext;
  };

  it('should allow access if no roles are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(null);
    const ctx = createMockContext(Role.USER);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should throw ForbiddenException if user is not authenticated', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.USER]);
    const ctx = createMockContext(undefined);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should allow ADMIN to access ADMIN-only endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);
    const ctx = createMockContext(Role.ADMIN);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow ADMIN to access MODERATOR endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.MODERATOR]);
    const ctx = createMockContext(Role.ADMIN);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow MODERATOR to access MODERATOR endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.MODERATOR]);
    const ctx = createMockContext(Role.MODERATOR);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should deny MODERATOR access to ADMIN-only endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);
    const ctx = createMockContext(Role.MODERATOR);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should deny ordinary USER access to MODERATOR endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.MODERATOR]);
    const ctx = createMockContext(Role.USER);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
