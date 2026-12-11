import { Injectable, Logger } from '@nestjs/common';
import { EmailDeliveryStatus } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../common/prisma/prisma.service';
import { renderMarketLensEmail, EmailTemplateData } from './email-templates';

export type NotificationCategory =
  | 'SUPPLIER_REGISTRATION'
  | 'ACCOUNT_VERIFICATION'
  | 'NEW_LISTING'
  | 'NEW_DEMAND'
  | 'NEW_MESSAGE'
  | 'DEMAND_RESPONSE'
  | 'PURCHASE_INQUIRY'
  | 'OFFER_UPDATE'
  | 'CONTRACT_UPDATE'
  | 'PAYMENT_CONFIRMATION'
  | 'SUBSCRIPTION_REMINDER'
  | 'ADMIN_ANNOUNCEMENT'
  | 'SECURITY_ALERT';

const ESSENTIAL_NOTIFICATION_TYPES = new Set<NotificationCategory>([
  'SUPPLIER_REGISTRATION',
  'ACCOUNT_VERIFICATION',
  'PAYMENT_CONFIRMATION',
  'SUBSCRIPTION_REMINDER',
  'SECURITY_ALERT',
]);

export interface SendTemplatedEmailParams {
  userId?: string;
  recipientEmail: string;
  notificationType: NotificationCategory;
  subject: string;
  template: EmailTemplateData;
  dedupKey?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  private getProvider(): 'resend' | 'sendgrid' | 'smtp' {
    const raw = (process.env.EMAIL_PROVIDER || 'resend').toLowerCase().trim();
    if (raw === 'sendgrid') return 'sendgrid';
    if (raw === 'smtp') return 'smtp';
    return 'resend';
  }

  private getFromAddress(): string {
    return process.env.EMAIL_FROM || 'MarketLens ET <noreply@marketlens.et>';
  }

  /**
   * Checks whether a user allows a given notification category.
   * Essential security and transaction emails cannot be opted out.
   */
  private async isAllowedByPreferences(
    userId: string | undefined,
    notificationType: NotificationCategory,
  ): Promise<boolean> {
    if (ESSENTIAL_NOTIFICATION_TYPES.has(notificationType)) {
      return true;
    }
    if (!userId) {
      return true;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        emailAlerts: true,
        emailPrefNewMessage: true,
        emailPrefOfferUpdates: true,
        emailPrefListings: true,
        emailPrefAnnouncements: true,
      },
    });

    if (!user) return false;
    if (!user.emailAlerts) return false;

    switch (notificationType) {
      case 'NEW_MESSAGE':
        return user.emailPrefNewMessage;
      case 'OFFER_UPDATE':
      case 'CONTRACT_UPDATE':
      case 'PURCHASE_INQUIRY':
      case 'DEMAND_RESPONSE':
        return user.emailPrefOfferUpdates;
      case 'NEW_LISTING':
      case 'NEW_DEMAND':
        return user.emailPrefListings;
      case 'ADMIN_ANNOUNCEMENT':
        return user.emailPrefAnnouncements;
      default:
        return true;
    }
  }

  /**
   * Sends a templated transactional email with deduplication, preference checks,
   * and full delivery/failure tracking in `EmailNotification`.
   */
  async sendTemplatedEmail(params: SendTemplatedEmailParams) {
    const provider = this.getProvider();

    // 1. Deduplication check (last 15 minutes)
    if (params.dedupKey) {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      const duplicate = await this.prisma.emailNotification.findFirst({
        where: {
          dedupKey: params.dedupKey,
          createdAt: { gte: fifteenMinutesAgo },
          status: { in: [EmailDeliveryStatus.SENT, EmailDeliveryStatus.PENDING] },
        },
      });
      if (duplicate) {
        this.logger.debug(`Skipped duplicate email notification for dedupKey=${params.dedupKey}`);
        return duplicate;
      }
    }

    // 2. Preference check (essential notifications bypass opt-out)
    const allowed = await this.isAllowedByPreferences(params.userId, params.notificationType);
    if (!allowed) {
      return this.prisma.emailNotification.create({
        data: {
          userId: params.userId || null,
          recipientEmail: params.recipientEmail,
          subject: params.subject,
          notificationType: params.notificationType,
          status: EmailDeliveryStatus.SKIPPED_PREFERENCE,
          provider,
          dedupKey: params.dedupKey || null,
        },
      });
    }

    // 3. Create PENDING tracking record
    const record = await this.prisma.emailNotification.create({
      data: {
        userId: params.userId || null,
        recipientEmail: params.recipientEmail,
        subject: params.subject,
        notificationType: params.notificationType,
        status: EmailDeliveryStatus.PENDING,
        provider,
        dedupKey: params.dedupKey || null,
      },
    });

    const html = renderMarketLensEmail(params.template);

    try {
      const providerRef = await this.dispatchToProvider(provider, {
        to: params.recipientEmail,
        subject: params.subject,
        html,
      });

      return await this.prisma.emailNotification.update({
        where: { id: record.id },
        data: {
          status: EmailDeliveryStatus.SENT,
          providerReference: providerRef,
          sentAt: new Date(),
        },
      });
    } catch (error: any) {
      const message = error?.message || 'Unknown email provider error';
      this.logger.warn(
        `Email delivery failed [${provider}] for ${params.recipientEmail} (${params.notificationType}): ${message}`,
      );

      return await this.prisma.emailNotification.update({
        where: { id: record.id },
        data: {
          status: EmailDeliveryStatus.FAILED,
          errorMessage: message.slice(0, 1000),
        },
      });
    }
  }

  private async dispatchToProvider(
    provider: 'resend' | 'sendgrid' | 'smtp',
    payload: { to: string; subject: string; html: string },
  ): Promise<string> {
    const from = this.getFromAddress();

    if (provider === 'resend') {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        throw new Error('RESEND_API_KEY is not configured');
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        }),
      });

      const resJson = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(resJson?.message || `Resend HTTP ${response.status}`);
      }
      return resJson?.id || `resend_${Date.now()}`;
    }

    if (provider === 'sendgrid') {
      const apiKey = process.env.SENDGRID_API_KEY;
      if (!apiKey) {
        throw new Error('SENDGRID_API_KEY is not configured');
      }

      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: payload.to }] }],
          from: { email: this.extractEmail(from), name: 'MarketLens ET' },
          subject: payload.subject,
          content: [{ type: 'text/html', value: payload.html }],
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`SendGrid HTTP ${response.status}: ${errText}`);
      }
      return response.headers.get('x-message-id') || `sendgrid_${Date.now()}`;
    }

    // SMTP via Nodemailer
    const host = process.env.SMTP_HOST;
    if (!host) {
      throw new Error('SMTP_HOST is not configured');
    }

    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });

    const info = await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    });

    return info.messageId || `smtp_${Date.now()}`;
  }

  private extractEmail(fromHeader: string): string {
    const match = fromHeader.match(/<([^>]+)>/);
    return match ? match[1] : fromHeader;
  }

  async getUserPreferences(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        smsAlerts: true,
        emailAlerts: true,
        pushAlerts: true,
        emailPrefNewMessage: true,
        emailPrefOfferUpdates: true,
        emailPrefListings: true,
        emailPrefAnnouncements: true,
      },
    });
  }

  async updateUserPreferences(
    userId: string,
    prefs: {
      smsAlerts?: boolean;
      emailAlerts?: boolean;
      pushAlerts?: boolean;
      emailPrefNewMessage?: boolean;
      emailPrefOfferUpdates?: boolean;
      emailPrefListings?: boolean;
      emailPrefAnnouncements?: boolean;
    },
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(prefs.smsAlerts !== undefined ? { smsAlerts: prefs.smsAlerts } : {}),
        ...(prefs.emailAlerts !== undefined ? { emailAlerts: prefs.emailAlerts } : {}),
        ...(prefs.pushAlerts !== undefined ? { pushAlerts: prefs.pushAlerts } : {}),
        ...(prefs.emailPrefNewMessage !== undefined
          ? { emailPrefNewMessage: prefs.emailPrefNewMessage }
          : {}),
        ...(prefs.emailPrefOfferUpdates !== undefined
          ? { emailPrefOfferUpdates: prefs.emailPrefOfferUpdates }
          : {}),
        ...(prefs.emailPrefListings !== undefined
          ? { emailPrefListings: prefs.emailPrefListings }
          : {}),
        ...(prefs.emailPrefAnnouncements !== undefined
          ? { emailPrefAnnouncements: prefs.emailPrefAnnouncements }
          : {}),
      },
      select: {
        smsAlerts: true,
        emailAlerts: true,
        pushAlerts: true,
        emailPrefNewMessage: true,
        emailPrefOfferUpdates: true,
        emailPrefListings: true,
        emailPrefAnnouncements: true,
      },
    });
  }

  async getUserEmailHistory(userId: string, limit = 30) {
    return this.prisma.emailNotification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
      select: {
        id: true,
        subject: true,
        notificationType: true,
        status: true,
        provider: true,
        retryCount: true,
        sentAt: true,
        createdAt: true,
        errorMessage: true,
      },
    });
  }

  async retryFailedEmails(maxRetries = 3) {
    const failed = await this.prisma.emailNotification.findMany({
      where: {
        status: EmailDeliveryStatus.FAILED,
        retryCount: { lt: maxRetries },
      },
      orderBy: { createdAt: 'asc' },
      take: 25,
    });

    let retried = 0;
    let succeeded = 0;
    const provider = this.getProvider();

    for (const item of failed) {
      retried++;
      try {
        const html = renderMarketLensEmail({
          recipientName: 'MarketLens User',
          title: item.subject,
          bodyParagraphs: [
            `This is an automated retry for your ${item.notificationType.replace(/_/g, ' ').toLowerCase()} notification on MarketLens ET.`,
          ],
          ctaLabel: 'Open MarketLens ET',
          ctaUrl: '/messages',
        });

        const ref = await this.dispatchToProvider(provider, {
          to: item.recipientEmail,
          subject: item.subject,
          html,
        });

        await this.prisma.emailNotification.update({
          where: { id: item.id },
          data: {
            status: EmailDeliveryStatus.SENT,
            providerReference: ref,
            retryCount: { increment: 1 },
            errorMessage: null,
            sentAt: new Date(),
          },
        });
        succeeded++;
      } catch (err: any) {
        await this.prisma.emailNotification.update({
          where: { id: item.id },
          data: {
            retryCount: { increment: 1 },
            errorMessage: (err?.message || 'Retry failed').slice(0, 1000),
          },
        });
      }
    }

    return { retried, succeeded };
  }
}
