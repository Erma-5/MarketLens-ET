import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role } from '@prisma/client';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  timestamp: number;
  type: 'submission' | 'payment' | 'subscription' | 'price' | 'market' | 'admin';
  actionStatus: 'approved' | 'rejected' | 'needs_correction' | 'pending' | 'info';
  link?: string;
  details?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) { }

  private formatTimeAgo(date: Date | null | undefined): string {
    if (!date) return 'Recently';
    const now = Date.now();
    const diffMs = now - new Date(date).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(date).toLocaleDateString();
  }

  async getUserNotifications(user: { id: string; role: Role }) {
    const notifications: NotificationItem[] = [];

    // 1. Fetch user's price reports that have been moderated or submitted
    const reports = await this.prisma.priceReport.findMany({
      where: { contributorId: user.id },
      include: {
        product: { select: { name: true } },
        market: { select: { name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 15,
    });

    for (const r of reports) {
      const productName = r.product?.name || 'Produce';
      const marketName = r.market?.name || 'Market';
      const timeDate = r.moderatedAt || r.updatedAt;

      if (r.status === 'APPROVED') {
        notifications.push({
          id: `report-approved-${r.id}`,
          title: `Submission Approved: ${productName}`,
          message: `Your price report for ${productName} at ${marketName} was approved by moderators and added to the market index.`,
          time: this.formatTimeAgo(timeDate),
          timestamp: new Date(timeDate).getTime(),
          type: 'submission',
          actionStatus: 'approved',
          link: '/my-reports',
          details: { reportId: r.id, status: r.status },
        });
      } else if (r.status === 'REJECTED') {
        notifications.push({
          id: `report-rejected-${r.id}`,
          title: `Submission Rejected: ${productName}`,
          message: `Your price report for ${productName} at ${marketName} was rejected. Reason: ${r.moderationReason || 'Did not meet verification guidelines.'}`,
          time: this.formatTimeAgo(timeDate),
          timestamp: new Date(timeDate).getTime(),
          type: 'submission',
          actionStatus: 'rejected',
          link: '/my-reports',
          details: { reportId: r.id, status: r.status, reason: r.moderationReason },
        });
      } else if (r.status === 'NEEDS_CORRECTION') {
        notifications.push({
          id: `report-correction-${r.id}`,
          title: `Submission Needs Correction: ${productName}`,
          message: `Moderator requested changes on ${productName} at ${marketName}: ${r.moderationReason || 'Please verify price.'}`,
          time: this.formatTimeAgo(timeDate),
          timestamp: new Date(timeDate).getTime(),
          type: 'submission',
          actionStatus: 'needs_correction',
          link: '/my-reports',
          details: { reportId: r.id, status: r.status, reason: r.moderationReason },
        });
      }
    }

    // 2. Fetch user's payments (Approvals, Rejections, Pending)
    const payments = await this.prisma.payment.findMany({
      where: { userId: user.id },
      include: {
        subscription: {
          include: { plan: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 15,
    });

    for (const p of payments) {
      const planName = p.subscription?.plan?.name || 'Premium Subscription';
      const timeDate = p.verifiedAt || p.updatedAt;

      if (p.status === 'SUCCESS') {
        notifications.push({
          id: `payment-approved-${p.id}`,
          title: `Payment Approved & Subscription Active`,
          message: `Admin verified your payment of ${p.amount} ${p.currency} (Ref: ${p.merchantReference}). Your ${planName} is now fully active!`,
          time: this.formatTimeAgo(timeDate),
          timestamp: new Date(timeDate).getTime(),
          type: 'payment',
          actionStatus: 'approved',
          link: '/my-subscription',
          details: { paymentId: p.id, reference: p.merchantReference },
        });
      } else if (p.status === 'REJECTED') {
        notifications.push({
          id: `payment-rejected-${p.id}`,
          title: `Payment Verification Rejected`,
          message: `Your payment (Ref: ${p.merchantReference}) was rejected by admin. Reason: ${p.rejectionReason || 'Invalid bank reference number or unverified transfer receipt.'}`,
          time: this.formatTimeAgo(timeDate),
          timestamp: new Date(timeDate).getTime(),
          type: 'payment',
          actionStatus: 'rejected',
          link: '/my-subscription',
          details: { paymentId: p.id, reference: p.merchantReference, reason: p.rejectionReason },
        });
      } else if (p.status === 'PENDING') {
        notifications.push({
          id: `payment-pending-${p.id}`,
          title: `Payment Awaiting Admin Verification`,
          message: `Your payment reference ${p.merchantReference} for ${p.amount} ${p.currency} has been submitted and is currently pending administrator verification.`,
          time: this.formatTimeAgo(p.createdAt),
          timestamp: new Date(p.createdAt).getTime(),
          type: 'payment',
          actionStatus: 'pending',
          link: '/my-subscription',
          details: { paymentId: p.id, reference: p.merchantReference },
        });
      }
    }

    // 3. User Subscriptions (Expired / Cancelled / Active)
    const subscriptions = await this.prisma.subscription.findMany({
      where: { userId: user.id },
      include: { plan: true },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    });

    for (const s of subscriptions) {
      const planName = s.plan?.name || 'Premium Plan';
      if (s.status === 'EXPIRED') {
        notifications.push({
          id: `sub-expired-${s.id}`,
          title: `Subscription Expired`,
          message: `Your ${planName} access has expired. Renew your plan to continue accessing unlimited market comparisons and reports.`,
          time: this.formatTimeAgo(s.expiresAt || s.updatedAt),
          timestamp: new Date(s.expiresAt || s.updatedAt).getTime(),
          type: 'subscription',
          actionStatus: 'rejected',
          link: '/subscribe',
          details: { subscriptionId: s.id },
        });
      } else if (s.status === 'CANCELLED' || s.status === 'REJECTED') {
        notifications.push({
          id: `sub-status-${s.id}-${s.status}`,
          title: `Subscription ${s.status}`,
          message: `Your ${planName} subscription status is currently marked as ${s.status}.`,
          time: this.formatTimeAgo(s.updatedAt),
          timestamp: new Date(s.updatedAt).getTime(),
          type: 'subscription',
          actionStatus: 'rejected',
          link: '/my-subscription',
          details: { subscriptionId: s.id },
        });
      }
    }

    // 4. If Admin or Moderator: Add admin action queue reminders
    if (user.role === Role.ADMIN || user.role === Role.MODERATOR) {
      const [pendingPaymentsCount, pendingReportsCount] = await Promise.all([
        this.prisma.payment.count({ where: { status: 'PENDING' } }),
        this.prisma.priceReport.count({ where: { status: { in: ['PENDING', 'NEEDS_CORRECTION'] } } }),
      ]);

      if (pendingPaymentsCount > 0 && user.role === Role.ADMIN) {
        notifications.push({
          id: `admin-pending-payments-${pendingPaymentsCount}`,
          title: `Action Required: Pending Payments (${pendingPaymentsCount})`,
          message: `There ${pendingPaymentsCount === 1 ? 'is 1 user payment' : `are ${pendingPaymentsCount} user payments`} waiting for manual verification and approval.`,
          time: 'Active queue',
          timestamp: Date.now() + 1000,
          type: 'admin',
          actionStatus: 'pending',
          link: '/admin',
          details: { pendingCount: pendingPaymentsCount },
        });
      }

      if (pendingReportsCount > 0) {
        notifications.push({
          id: `admin-pending-reports-${pendingReportsCount}`,
          title: `Moderation Queue: Pending Reports (${pendingReportsCount})`,
          message: `${pendingReportsCount} price observation ${pendingReportsCount === 1 ? 'report requires' : 'reports require'} verification in the Moderation queue.`,
          time: 'Active queue',
          timestamp: Date.now() + 500,
          type: 'admin',
          actionStatus: 'pending',
          link: '/admin',
          details: { pendingCount: pendingReportsCount },
        });
      }
    }

    // 4. Price Watchlist Drops for this user
    const userWatchlists = await this.prisma.watchlist.findMany({
      where: { userId: user.id, isActive: true },
      include: {
        product: {
          include: {
            advertisements: {
              where: { status: 'ACTIVE' },
              orderBy: { price: 'asc' },
              take: 1,
              include: { market: true },
            },
          },
        },
      },
    });

    for (const w of userWatchlists) {
      const lowestAd = w.product.advertisements[0];
      if (lowestAd && w.targetPrice && Number(lowestAd.price) <= Number(w.targetPrice)) {
        notifications.push({
          id: `watchlist-drop-${w.id}-${lowestAd.id}`,
          title: `Price Drop Alert: ${w.product.name}!`,
          message: `Price dropped to ${Number(lowestAd.price).toFixed(2)} ETB (below your target ${Number(w.targetPrice).toFixed(2)} ETB) at ${lowestAd.market?.name}.`,
          time: 'Active Alert',
          timestamp: Date.now() + 2000,
          type: 'price',
          actionStatus: 'approved',
          link: '/marketplace',
          details: { productId: w.productId, currentPrice: lowestAd.price },
        });
      }
    }

    // 5. Admin & Moderator Staff Alerts
    notifications.push(
      {
        id: 'global-price-pulse-tomatoes',
        title: 'Price Trend Alert: Fresh Produce',
        message: 'Regional vegetable price indexes in Southern & Central markets experienced fresh weekly supplier updates.',
        time: 'Today',
        timestamp: Date.now() - 3600 * 1000 * 2,
        type: 'price',
        actionStatus: 'info',
        link: '/compare',
      },
      {
        id: 'global-market-expansion',
        title: 'Regional Market Hubs Updated',
        message: 'Merkato (Addis Ababa), Hawassa, and Arba Minch central retail & wholesale benchmarks are synchronized.',
        time: 'Yesterday',
        timestamp: Date.now() - 3600 * 1000 * 24,
        type: 'market',
        actionStatus: 'info',
        link: '/markets',
      },
    );

    // 6. Fetch Database Notifications (e.g. Lost Sales, B2B Inquiries, etc.)
    const dbNotifs = await this.prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    for (const dn of dbNotifs) {
      const lowerType = dn.type.toLowerCase();
      const mappedType = lowerType.includes('price')
        ? 'price'
        : lowerType.includes('payment')
        ? 'payment'
        : lowerType.includes('sales') || lowerType.includes('admin') || lowerType.includes('security')
        ? 'admin'
        : 'market';
      notifications.push({
        id: dn.id,
        title: dn.title,
        message: dn.message,
        time: this.formatTimeAgo(dn.createdAt),
        timestamp: dn.createdAt.getTime(),
        type: mappedType,
        actionStatus: dn.isRead ? 'info' : 'pending',
        link: dn.link || '/messages',
        details: { isRead: dn.isRead, type: dn.type },
      });
    }

    // Sort by timestamp descending
    notifications.sort((a, b) => b.timestamp - a.timestamp);

    return notifications;
  }

  async markAsRead(id: string, userId: string) {
    const notif = await this.prisma.notification.findFirst({
      where: { id, userId },
      select: { id: true, isRead: true, campaignId: true, campaignRecipientId: true },
    });

    const res = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });

    if (notif && !notif.isRead && notif.campaignRecipientId && notif.campaignId) {
      await this.prisma.adminNotificationRecipient.updateMany({
        where: { id: notif.campaignRecipientId, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      const readCount = await this.prisma.adminNotificationRecipient.count({
        where: { campaignId: notif.campaignId, isRead: true },
      });
      await this.prisma.adminNotificationCampaign.update({
        where: { id: notif.campaignId },
        data: { readCount },
      });
    }

    return res;
  }

  async markAllAsRead(userId: string) {
    const unreadCampaignNotifs = await this.prisma.notification.findMany({
      where: { userId, isRead: false, campaignId: { not: null } },
      select: { campaignId: true, campaignRecipientId: true },
    });

    const res = await this.prisma.notification.updateMany({
      where: { userId },
      data: { isRead: true },
    });

    if (unreadCampaignNotifs.length > 0) {
      const recIds = unreadCampaignNotifs
        .map((n) => n.campaignRecipientId)
        .filter((x): x is string => Boolean(x));
      if (recIds.length > 0) {
        await this.prisma.adminNotificationRecipient.updateMany({
          where: { id: { in: recIds }, isRead: false },
          data: { isRead: true, readAt: new Date() },
        });
      }
      const campaignIds = Array.from(
        new Set(unreadCampaignNotifs.map((n) => n.campaignId).filter((x): x is string => Boolean(x))),
      );
      for (const cid of campaignIds) {
        const readCount = await this.prisma.adminNotificationRecipient.count({
          where: { campaignId: cid, isRead: true },
        });
        await this.prisma.adminNotificationCampaign.update({
          where: { id: cid },
          data: { readCount },
        });
      }
    }

    return res;
  }
}

