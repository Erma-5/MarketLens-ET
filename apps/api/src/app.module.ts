import { Module } from '@nestjs/common';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { MarketsModule } from './markets/markets.module';
import { PriceReportsModule } from './price-reports/price-reports.module';
import { ComparisonsModule } from './comparisons/comparisons.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { PaymentModule } from './payment/payment.module';
import { ModerationModule } from './moderation/moderation.module';
import { AdminTasksModule } from './moderation/admin-tasks.module';
import { HeroImagesModule } from './hero-images/hero-images.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EmailModule } from './email/email.module';
import { MessagingModule } from './messaging/messaging.module';
import { PurchaseOfferModule } from './purchase-offers/purchase-offers.module';
import { CommunicationAdminModule } from './communication-admin/communication-admin.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { EngagementModule } from './engagement/engagement.module';
import { ContractsModule } from './contracts/contracts.module';
import { AuditModule } from './audit/audit.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaService } from './common/prisma/prisma.service';
import { AppController } from './app.controller';

@Module({
  imports: [
    SubscriptionsModule,
    PaymentModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute window
        limit: 120, // 120 requests per minute
      },
    ]),
    AuditModule,
    AuthModule,
    ProductsModule,
    MarketsModule,
    PriceReportsModule,
    ComparisonsModule,
    AnalyticsModule,
    ModerationModule,
    AdminTasksModule,
    HeroImagesModule,
    MarketplaceModule,
    NotificationsModule,
    EmailModule,
    MessagingModule,
    PurchaseOfferModule,
    CommunicationAdminModule,
    RecommendationsModule,
    EngagementModule,
    ContractsModule,
  ],
  controllers: [AppController],
  providers: [
    PrismaService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule {}
