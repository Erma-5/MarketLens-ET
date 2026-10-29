import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role, AccountStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Hashes a password using crypto.scrypt with a random 16-byte salt (memory-hard).
   */
  async hashPassword(password: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const salt = crypto.randomBytes(16).toString('hex');
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) return reject(err);
        resolve(`scrypt:${salt}:${derivedKey.toString('hex')}`);
      });
    });
  }

  /**
   * Secure constant-time verification of password against stored hash.
   */
  async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    // 1. Support legacy / seed PBKDF2 format: pbkdf2Sync with marketlens_dev_salt
    if (!storedHash.startsWith('scrypt:')) {
      const devHash = crypto.pbkdf2Sync(password, 'marketlens_dev_salt', 10000, 64, 'sha512').toString('hex');
      return crypto.timingSafeEqual(Buffer.from(devHash), Buffer.from(storedHash));
    }

    // 2. Scrypt format: scrypt:salt:key
    const [, salt, key] = storedHash.split(':');
    if (!salt || !key) return false;

    return new Promise((resolve) => {
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) return resolve(false);
        try {
          const isMatch = crypto.timingSafeEqual(
            Buffer.from(key, 'hex'),
            derivedKey,
          );
          resolve(isMatch);
        } catch {
          resolve(false);
        }
      });
    });
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException('An account with this email address already exists');
    }

    const passwordHash = await this.hashPassword(dto.password);

    // Rule: users cannot grant themselves elevated roles
    const user = await this.prisma.user.create({
      data: {
        displayName: dto.displayName.trim(),
        email: dto.email.toLowerCase().trim(),
        passwordHash,
        role: Role.USER, // strictly enforced default
        accountStatus: AccountStatus.ACTIVE,
      },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        accountStatus: true,
        createdAt: true,
      },
    });

    await this.auditService.logAction({
      actorId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.id,
      metadata: { email: user.email },
    });

    const token = this.generateToken(user);
    return { user, token };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await this.verifyPassword(dto.password, user.passwordHash);
    if (!isMatch) {
      this.logger.warn(`Failed login attempt for user: ${dto.email}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.accountStatus === AccountStatus.SUSPENDED) {
      throw new UnauthorizedException('Your account is currently suspended. Please contact moderation.');
    }

    const safeUser = {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      createdAt: user.createdAt,
    };

    const token = this.generateToken(safeUser);

    await this.auditService.logAction({
      actorId: user.id,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: user.id,
    });

    return { user: safeUser, token };
  }

  generateToken(user: { id: string; email: string; role: Role }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return this.jwtService.sign(payload);
  }
}
