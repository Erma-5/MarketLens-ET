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
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { Role, AccountStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
  ) { }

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

  private isValidHttpUrl(value: string): boolean {
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private validateRoleAndProfileFields(
    data: {
      role?: string;
      businessName?: string;
      contactPhone?: string;
      address1?: string;
      address2?: string;
      mapLink?: string;
      password?: string;
      confirmPassword?: string;
    },
    requirePasswordMatch: boolean,
  ) {
    if (data.role !== 'USER' && data.role !== 'VENDOR') {
      throw new BadRequestException(
        'Please select a valid account role: Customer / Shopper or Vendor / Shop Owner.',
      );
    }

    if (data.role === 'VENDOR') {
      if (requirePasswordMatch && data.confirmPassword !== undefined && data.password !== data.confirmPassword) {
        throw new BadRequestException('Passwords do not match. Please repeat your password carefully.');
      }
      if (!data.businessName || !data.businessName.trim()) {
        throw new BadRequestException('Business / Shop name is required for Vendor / Shop Owner accounts.');
      }
      if (!data.contactPhone || !data.contactPhone.trim()) {
        throw new BadRequestException('Business phone number is required for Vendor / Shop Owner accounts.');
      }
      if (!data.address1 || !data.address1.trim()) {
        throw new BadRequestException('Please select an address or enter at least one business address.');
      }
      if (data.mapLink && data.mapLink.trim() && !this.isValidHttpUrl(data.mapLink)) {
        throw new BadRequestException('Location / Map link must be a valid URL starting with http:// or https://.');
      }
    } else {
      if (!data.mapLink || !data.mapLink.trim()) {
        throw new BadRequestException('Location / Map link is required for Customer / Shopper accounts.');
      }
      if (!this.isValidHttpUrl(data.mapLink)) {
        throw new BadRequestException('Map link must be a valid URL starting with http:// or https://.');
      }
    }
  }

  private async upsertSavedAddresses(addresses: Array<string | undefined>, createdById?: string) {
    for (const raw of addresses) {
      const label = raw?.trim();
      if (!label) continue;
      await this.prisma.savedAddress.upsert({
        where: { label },
        update: {},
        create: {
          label,
          isCustom: true,
          createdById: createdById || null,
        },
      });
    }
  }

  private async notifyAdminsOfRegistration(
    user: { id: string; displayName: string; email: string; role: Role },
    details?: { businessName?: string; address1?: string; address2?: string; mapLink?: string },
  ) {
    try {
      const admins = await this.prisma.user.findMany({
        where: {
          role: { in: [Role.ADMIN, Role.SUPER_ADMIN] },
          accountStatus: AccountStatus.ACTIVE,
        },
        select: { id: true },
      });
      if (admins.length === 0) return;

      const isVendor = user.role === Role.VENDOR;
      const roleLabel = isVendor ? 'Vendor / Shop Owner' : 'Customer / Shopper';
      const extraInfo = isVendor
        ? `Business: ${details?.businessName || user.displayName} | Address: ${details?.address1 || 'N/A'}${details?.address2 ? ` / ${details.address2}` : ''}`
        : `Map Link: ${details?.mapLink || 'Provided'}`;

      await this.prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: 'ADMIN_USER_REGISTRATION',
          priority: 'IMPORTANT',
          title: `New ${roleLabel} Registered: ${user.displayName}`,
          message: `${user.displayName} (${user.email}) registered as ${roleLabel}. ${extraInfo}`,
          link: '/admin?tab=registered-users',
          actionLabel: 'View Registered Users',
        })),
      });
    } catch (err) {
      this.logger.warn(`Failed to create admin registration notification: ${err}`);
    }
  }

  async getAddressPicklist() {
    const saved = await this.prisma.savedAddress.findMany({
      orderBy: { label: 'asc' },
      select: { id: true, label: true, isCustom: true },
    });

    if (saved.length === 0) {
      const markets = await this.prisma.market.findMany({
        where: { isActive: true },
        select: { name: true, city: true },
        take: 25,
      });
      const defaultLabels = Array.from(
        new Set([
          ...markets.map((m) => `${m.name}, ${m.city}`),
          'Merkato, Addis Ketema, Addis Ababa',
          'Piassa, Arada, Addis Ababa',
          'Bole Medhanialem, Addis Ababa',
          'Shola Market, Yeka, Addis Ababa',
          'Hawassa Central Market, Hawassa',
          'Adama Central Market, Adama',
        ]),
      );
      for (const label of defaultLabels) {
        await this.prisma.savedAddress.upsert({
          where: { label },
          update: {},
          create: { label, isCustom: false },
        });
      }
      return this.prisma.savedAddress.findMany({
        orderBy: { label: 'asc' },
        select: { id: true, label: true, isCustom: true },
      });
    }

    return saved;
  }

  async register(dto: RegisterDto) {
    this.validateRoleAndProfileFields(dto, true);

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException('An account with this email address already exists');
    }

    const passwordHash = await this.hashPassword(dto.password);

    const isVendor = dto.role === 'VENDOR';
    const assignedRole = isVendor ? Role.VENDOR : Role.USER;

    const user = await this.prisma.user.create({
      data: {
        displayName: dto.displayName.trim(),
        email: dto.email.toLowerCase().trim(),
        passwordHash,
        mapLink: dto.mapLink?.trim() || null,
        profileCompleted: true,
        role: assignedRole,
        accountStatus: AccountStatus.ACTIVE,
      },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        mapLink: true,
        profileCompleted: true,
        accountStatus: true,
        createdAt: true,
      },
    });

    if (isVendor) {
      await this.prisma.vendorProfile.create({
        data: {
          userId: user.id,
          businessName: dto.businessName!.trim(),
          contactPhone: dto.contactPhone!.trim(),
          contactEmail: user.email,
          address1: dto.address1!.trim(),
          address2: dto.address2?.trim() || null,
          mapLink: dto.mapLink?.trim() || null,
          verificationStatus: 'PENDING_VERIFICATION',
        },
      });
      await this.upsertSavedAddresses([dto.address1, dto.address2], user.id);
    }

    await this.auditService.logAction({
      actorId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.id,
      metadata: {
        email: user.email,
        role: user.role,
        businessName: dto.businessName?.trim(),
        address1: dto.address1?.trim(),
        address2: dto.address2?.trim(),
      },
    });

    await this.notifyAdminsOfRegistration(user, {
      businessName: dto.businessName?.trim(),
      address1: dto.address1?.trim(),
      address2: dto.address2?.trim(),
      mapLink: dto.mapLink?.trim(),
    });

    await this.emailService.sendTemplatedEmail({
      userId: user.id,
      recipientEmail: user.email,
      notificationType: isVendor ? 'SUPPLIER_REGISTRATION' : 'SECURITY_ALERT',
      subject: isVendor
        ? 'Welcome to MarketLens ET — Supplier Registration Received'
        : 'Welcome to MarketLens ET — Account Security Confirmation',
      dedupKey: `register:${user.id}`,
      template: {
        recipientName: user.displayName,
        title: isVendor ? 'Supplier Registration & Verification' : 'Welcome to MarketLens ET',
        bodyParagraphs: isVendor
          ? [
              'Thank you for registering as a verified supplier/vendor on MarketLens ET.',
              'Your business profile is queued for verification, and you can already communicate with interested demanders and publish product listings.',
            ]
          : [
              'Your MarketLens ET account has been created successfully.',
              'You can now compare verified market prices, contact suppliers directly, and manage your email notification preferences.',
            ],
        ctaLabel: isVendor ? 'Open Vendor Dashboard' : 'Explore Marketplace',
        ctaUrl: isVendor ? '/vendor/dashboard' : '/marketplace',
      },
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
      reputationScore: user.reputationScore,
      smsAlerts: user.smsAlerts,
      emailAlerts: user.emailAlerts,
      pushAlerts: user.pushAlerts,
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

  async googleAuth(dto: GoogleAuthDto) {
    let email = dto.email?.toLowerCase().trim();
    let displayName = dto.displayName?.trim();
    let googleId = dto.googleId?.trim();

    if (dto.idToken) {
      const response = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(dto.idToken)}`,
      );
      if (!response.ok) {
        throw new UnauthorizedException('Unable to verify Google account token. Please try again.');
      }
      const tokenInfo: any = await response.json();
      const configuredClientId = process.env.GOOGLE_CLIENT_ID;
      if (configuredClientId && tokenInfo.aud !== configuredClientId) {
        throw new UnauthorizedException('Google token audience mismatch.');
      }
      if (!tokenInfo.email || tokenInfo.email_verified === 'false') {
        throw new UnauthorizedException('Your Google account must have a verified email address.');
      }
      email = String(tokenInfo.email).toLowerCase().trim();
      displayName = String(tokenInfo.name || email.split('@')[0]).trim();
      googleId = String(tokenInfo.sub || '').trim() || undefined;
    }

    if (!email) {
      throw new BadRequestException('Google account email is required to continue.');
    }

    const existingUser = await this.prisma.user.findFirst({
      where: googleId ? { OR: [{ googleId }, { email }] } : { email },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        mapLink: true,
        profileCompleted: true,
        accountStatus: true,
        reputationScore: true,
        smsAlerts: true,
        emailAlerts: true,
        pushAlerts: true,
        createdAt: true,
      },
    });

    if (existingUser) {
      if (existingUser.accountStatus === AccountStatus.SUSPENDED) {
        throw new UnauthorizedException('Your account is currently suspended or rejected. Please contact support.');
      }

      if (existingUser.profileCompleted && !dto.role) {
        if (googleId) {
          await this.prisma.user.update({
            where: { id: existingUser.id },
            data: { googleId },
          });
        }
        const token = this.generateToken(existingUser);
        await this.auditService.logAction({
          actorId: existingUser.id,
          action: 'USER_GOOGLE_LOGIN',
          entityType: 'USER',
          entityId: existingUser.id,
        });
        return { requiresProfileCompletion: false, user: existingUser, token };
      }
    }

    // New Google user or incomplete profile: require role and required fields
    if (!dto.role) {
      return {
        requiresProfileCompletion: true,
        googleProfile: {
          email,
          displayName: displayName || email.split('@')[0],
          googleId: googleId || null,
        },
      };
    }

    this.validateRoleAndProfileFields(dto, false);
    const isVendor = dto.role === 'VENDOR';
    const assignedRole = isVendor ? Role.VENDOR : Role.USER;
    const finalName = displayName || existingUser?.displayName || email.split('@')[0];

    let savedUser: any;
    if (existingUser) {
      savedUser = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: {
          displayName: finalName,
          googleId: googleId || undefined,
          role: assignedRole,
          mapLink: dto.mapLink?.trim() || null,
          profileCompleted: true,
        },
        select: {
          id: true,
          displayName: true,
          email: true,
          role: true,
          mapLink: true,
          profileCompleted: true,
          accountStatus: true,
          createdAt: true,
        },
      });
    } else {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const passwordHash = await this.hashPassword(randomPassword);
      savedUser = await this.prisma.user.create({
        data: {
          displayName: finalName,
          email,
          passwordHash,
          googleId: googleId || null,
          mapLink: dto.mapLink?.trim() || null,
          profileCompleted: true,
          role: assignedRole,
          accountStatus: AccountStatus.ACTIVE,
        },
        select: {
          id: true,
          displayName: true,
          email: true,
          role: true,
          mapLink: true,
          profileCompleted: true,
          accountStatus: true,
          createdAt: true,
        },
      });
    }

    if (isVendor) {
      await this.prisma.vendorProfile.upsert({
        where: { userId: savedUser.id },
        update: {
          businessName: dto.businessName!.trim(),
          contactPhone: dto.contactPhone!.trim(),
          address1: dto.address1!.trim(),
          address2: dto.address2?.trim() || null,
          mapLink: dto.mapLink?.trim() || null,
        },
        create: {
          userId: savedUser.id,
          businessName: dto.businessName!.trim(),
          contactPhone: dto.contactPhone!.trim(),
          contactEmail: savedUser.email,
          address1: dto.address1!.trim(),
          address2: dto.address2?.trim() || null,
          mapLink: dto.mapLink?.trim() || null,
          verificationStatus: 'PENDING_VERIFICATION',
        },
      });
      await this.upsertSavedAddresses([dto.address1, dto.address2], savedUser.id);
    }

    await this.auditService.logAction({
      actorId: savedUser.id,
      action: 'USER_GOOGLE_REGISTERED',
      entityType: 'USER',
      entityId: savedUser.id,
      metadata: { email: savedUser.email, role: savedUser.role },
    });

    await this.notifyAdminsOfRegistration(savedUser, {
      businessName: dto.businessName?.trim(),
      address1: dto.address1?.trim(),
      address2: dto.address2?.trim(),
      mapLink: dto.mapLink?.trim(),
    });

    const token = this.generateToken(savedUser);
    return { requiresProfileCompletion: false, user: savedUser, token };
  }

  async updatePreferences(userId: string, prefs: { smsAlerts?: boolean; emailAlerts?: boolean; pushAlerts?: boolean }) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(prefs.smsAlerts !== undefined ? { smsAlerts: prefs.smsAlerts } : {}),
        ...(prefs.emailAlerts !== undefined ? { emailAlerts: prefs.emailAlerts } : {}),
        ...(prefs.pushAlerts !== undefined ? { pushAlerts: prefs.pushAlerts } : {}),
      },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        accountStatus: true,
        reputationScore: true,
        smsAlerts: true,
        emailAlerts: true,
        pushAlerts: true,
      },
    });
  }

  async updateMyProfile(
    userId: string,
    body: {
      displayName?: string;
      email?: string;
      mapLink?: string;
      businessName?: string;
      contactPhone?: string;
      address1?: string;
      address2?: string;
    },
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { vendorProfile: true },
    });
    if (!existing) throw new UnauthorizedException('User not found');

    if (body.email?.trim() && body.email.toLowerCase().trim() !== existing.email) {
      const conflict = await this.prisma.user.findUnique({
        where: { email: body.email.toLowerCase().trim() },
      });
      if (conflict) {
        throw new ConflictException('An account with this email already exists');
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(body.displayName?.trim() ? { displayName: body.displayName.trim() } : {}),
        ...(body.email?.trim() ? { email: body.email.toLowerCase().trim() } : {}),
        ...(body.mapLink !== undefined ? { mapLink: body.mapLink.trim() || null } : {}),
      },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        accountStatus: true,
        reputationScore: true,
        mapLink: true,
        smsAlerts: true,
        emailAlerts: true,
        pushAlerts: true,
        vendorProfile: true,
      },
    });

    if (existing.vendorProfile) {
      const updatedVendor = await this.prisma.vendorProfile.update({
        where: { userId },
        data: {
          ...(body.businessName?.trim() ? { businessName: body.businessName.trim() } : {}),
          ...(body.contactPhone?.trim() ? { contactPhone: body.contactPhone.trim() } : {}),
          ...(body.address1 !== undefined ? { address1: body.address1.trim() || null } : {}),
          ...(body.address2 !== undefined ? { address2: body.address2.trim() || null } : {}),
          ...(body.mapLink !== undefined ? { mapLink: body.mapLink.trim() || null } : {}),
        },
      });
      updatedUser.vendorProfile = updatedVendor;
    }

    return updatedUser;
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
