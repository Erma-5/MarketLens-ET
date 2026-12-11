import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import * as crypto from 'crypto';

export interface ChapaUssdWebhookPayload {
  sessionId: string;
  serviceCode: string;
  phoneNumber: string; // e.g. "+251912889900" or "0912889900"
  text: string;        // Nested user inputs, e.g. "", "1", "1*48", "2"
  networkCode?: string;
  operator?: string;   // e.g. "ethiotelecom"
}

export interface UssdResponse {
  type: 'CON' | 'END';
  message: string;
}

@Injectable()
export class ChapaUssdService {
  private readonly logger = new Logger(ChapaUssdService.name);
  private readonly webhookSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    this.webhookSecret = process.env.CHAPA_WEBHOOK_SECRET || 'chapa_test_webhook_secret_marketlens';
  }

  /**
   * Verify HMAC-SHA256 signature from Chapa Aggregator Webhook
   */
  verifySignature(rawBody: string, signature: string): boolean {
    if (!signature) {
      if (process.env.NODE_ENV !== 'production') return true;
      return false;
    }
    const computedHash = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(rawBody)
      .digest('hex');
    return computedHash === signature;
  }

  /**
   * Normalizes Ethiopian phone numbers into international (+251) and national (09...) formats
   */
  private normalizePhone(phone: string): { intl: string; local: string } {
    let clean = phone.replace(/[^0-9+]/g, '');
    if (clean.startsWith('09')) {
      return {
        intl: '+251' + clean.slice(1),
        local: clean,
      };
    } else if (clean.startsWith('251')) {
      return {
        intl: '+' + clean,
        local: '0' + clean.slice(3),
      };
    } else if (clean.startsWith('+251')) {
      return {
        intl: clean,
        local: '0' + clean.slice(4),
      };
    }
    return { intl: clean, local: clean };
  }

  /**
   * Main Handler for Chapa Aggregator USSD Webhook Sessions
   */
  async handleUssdSession(payload: ChapaUssdWebhookPayload): Promise<string> {
    const { sessionId, phoneNumber, text } = payload;
    const { intl, local } = this.normalizePhone(phoneNumber);

    this.logger.log(`[Chapa USSD] session=${sessionId} phone=${intl} text="${text}"`);

    // 1. Identify Vendor by phone number in VendorProfile or associated Shops
    const vendorProfile = await this.prisma.vendorProfile.findFirst({
      where: {
        OR: [
          { contactPhone: { contains: local } },
          { contactPhone: { contains: intl } },
          { shops: { some: { phoneContact: { contains: local } } } },
          { shops: { some: { phoneContact: { contains: intl } } } },
        ],
      },
      include: {
        shops: { include: { market: true } },
        advertisements: {
          where: { status: { in: ['ACTIVE', 'PAUSED'] } },
          include: { product: true, shop: true },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        },
      },
    });

    // If phone is not a registered vendor, show public/shopper menu or prompt registration
    if (!vendorProfile) {
      return this.handleShopperMenu(text);
    }

    // 2. Process Vendor USSD Navigation
    return this.handleVendorMenu(vendorProfile, text);
  }

  /**
   * USSD Menu for Registered Vendors (Stall owners / farmers)
   */
  private async handleVendorMenu(vendor: any, text: string): Promise<string> {
    const inputs = text ? text.split('*') : [];
    const step = inputs.length;

    // Root Screen
    if (step === 0 || text === '') {
      return (
        `CON MarketLens ET Vendor Hub\n` +
        `Welcome, ${vendor.businessName}!\n` +
        `1. Update Product Price\n` +
        `2. Confirm "SAME" (Keep Today)\n` +
        `3. Toggle In Stock / Sold Out\n` +
        `4. Check Today Views & Inquiries`
      );
    }

    const choice = inputs[0];

    // --- Option 1: Update Product Price ---
    if (choice === '1') {
      if (step === 1) {
        if (!vendor.advertisements || vendor.advertisements.length === 0) {
          return `END No active products listed. Please add products via web or call support.`;
        }
        let menu = `CON Select product to update:\n`;
        vendor.advertisements.forEach((ad: any, index: number) => {
          menu += `${index + 1}. ${ad.product?.name || ad.title} (${Number(ad.price).toFixed(0)} ETB)\n`;
        });
        return menu;
      }

      if (step === 2) {
        const itemIdx = parseInt(inputs[1], 10) - 1;
        const selectedAd = vendor.advertisements[itemIdx];
        if (!selectedAd) {
          return `END Invalid selection. Please dial again.`;
        }
        return `CON ${selectedAd.product?.name || selectedAd.title}\nCurrent: ${Number(selectedAd.price).toFixed(0)} ETB.\nEnter new price in ETB:`;
      }

      if (step === 3) {
        const itemIdx = parseInt(inputs[1], 10) - 1;
        const selectedAd = vendor.advertisements[itemIdx];
        const newPrice = parseFloat(inputs[2]);

        if (isNaN(newPrice) || newPrice <= 0) {
          return `END Error: Price must be a valid number above 0 ETB.`;
        }

        // Apply price update
        await this.prisma.advertisement.update({
          where: { id: selectedAd.id },
          data: {
            previousPrice: selectedAd.price,
            price: newPrice,
            lastPriceUpdatedAt: new Date(),
            updatedAt: new Date(),
          },
        });

        await this.auditService.logAction({
          actorId: vendor.userId,
          action: 'USSD_PRICE_UPDATE',
          entityType: 'ADVERTISEMENT',
          entityId: selectedAd.id,
          metadata: {
            channel: 'CHAPA_USSD',
            previousPrice: selectedAd.price,
            newPrice,
          },
        });

        return `END Success! ${selectedAd.product?.name} updated to ${newPrice.toFixed(0)} ETB. Shoppers now see your verified price.`;
      }
    }

    // --- Option 2: Quick "SAME" Confirmation ---
    if (choice === '2') {
      if (vendor.advertisements.length === 0) {
        return `END No products listed for verification.`;
      }

      // Mark all current ads as verified today
      await this.prisma.advertisement.updateMany({
        where: { vendorProfileId: vendor.id, status: 'ACTIVE' },
        data: {
          lastPriceUpdatedAt: new Date(),
          updatedAt: new Date(),
        },
      });

      return `END Thank you, ${vendor.businessName}! All your prices have been re-verified as active and accurate for today.`;
    }

    // --- Option 3: Toggle In Stock / Sold Out ---
    if (choice === '3') {
      if (step === 1) {
        let menu = `CON Select product to toggle:\n`;
        vendor.advertisements.forEach((ad: any, index: number) => {
          const status = ad.status === 'ACTIVE' ? 'In Stock' : 'Sold Out';
          menu += `${index + 1}. ${ad.product?.name || ad.title} [${status}]\n`;
        });
        return menu;
      }

      if (step === 2) {
        const itemIdx = parseInt(inputs[1], 10) - 1;
        const selectedAd = vendor.advertisements[itemIdx];
        if (!selectedAd) {
          return `END Invalid selection.`;
        }

        const newStatus = selectedAd.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
        await this.prisma.advertisement.update({
          where: { id: selectedAd.id },
          data: { status: newStatus, updatedAt: new Date() },
        });

        const statusLabel = newStatus === 'ACTIVE' ? 'IN STOCK' : 'SOLD OUT';
        return `END ${selectedAd.product?.name} is now marked as ${statusLabel}.`;
      }
    }

    // --- Option 4: Check Today Views & Inquiries ---
    if (choice === '4') {
      let totalViews = 0;
      let totalInquiries = 0;
      vendor.advertisements.forEach((ad: any) => {
        totalViews += ad.viewCount || 0;
        totalInquiries += ad.inquiryCount || 0;
      });

      return (
        `END MarketLens ET Stall Stats:\n` +
        `Total Shopper Views: ${totalViews}\n` +
        `Stall Call Inquiries: ${totalInquiries}\n` +
        `Trust Score: ${vendor.ratingAverage || '4.9'}/5.0 (Gold Verified)`
      );
    }

    return `END Invalid option. Please dial *804# again.`;
  }

  /**
   * USSD Menu for Shoppers or unregistered numbers
   */
  private async handleShopperMenu(text: string): Promise<string> {
    const inputs = text ? text.split('*') : [];
    const step = inputs.length;

    if (step === 0 || text === '') {
      return (
        `CON Welcome to MarketLens ET!\n` +
        `Find legal prices in Arba Minch markets.\n` +
        `1. Today's Tomato Price\n` +
        `2. Today's Onion Price\n` +
        `3. Register as a Stall Vendor\n` +
        `4. Customer Care Hotline`
      );
    }

    if (inputs[0] === '1') {
      const topAd = await this.prisma.advertisement.findFirst({
        where: { product: { slug: 'tomatoes' }, status: 'ACTIVE' },
        include: { market: true, shop: true },
        orderBy: { price: 'asc' },
      });
      if (!topAd) return `END Current tomato price: 45 - 50 ETB/kg in Sikela & Limat markets.`;
      return `END Best Tomato Price: ${Number(topAd.price).toFixed(0)} ETB/kg at ${topAd.market?.name} (${topAd.shop?.shopName}, ${topAd.shop?.shopNumber || ''}).`;
    }

    if (inputs[0] === '2') {
      const topAd = await this.prisma.advertisement.findFirst({
        where: { product: { slug: 'onions' }, status: 'ACTIVE' },
        include: { market: true, shop: true },
        orderBy: { price: 'asc' },
      });
      if (!topAd) return `END Current red onion price: 80 - 90 ETB/kg in Sikela market.`;
      return `END Best Onion Price: ${Number(topAd.price).toFixed(0)} ETB/kg at ${topAd.market?.name} (${topAd.shop?.shopName}).`;
    }

    if (inputs[0] === '3') {
      return `END To register your stall, please visit https://marketlens.et or call your local Arba Minch market agent at +251912889900.`;
    }

    if (inputs[0] === '4') {
      return `END MarketLens Support: Call 0912889900 or visit Arba Minch Sikela Commercial Center.`;
    }

    return `END Thank you for using MarketLens ET.`;
  }
}
