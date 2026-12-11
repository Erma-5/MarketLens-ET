import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('MarketLensBootstrap');
  const app = await NestFactory.create(AppModule);

  // Body parser limit configuration for photo uploads (up to 25MB)
  app.use(json({ limit: '25mb' }));
  app.use(urlencoded({ extended: true, limit: '25mb' }));

  // 1. Security Headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  // 2. Cookie Parser for secure HttpOnly sessions
  const cookieSecret = process.env.COOKIE_SECRET || 'dev_ephemeral_cookie_secret_marketlens';
  app.use(cookieParser(cookieSecret));

  // 3. CORS configuration restricted to authorized frontend origins
  const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.enableCors({
    origin: [frontendOrigin, 'http://127.0.0.1:5173', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // 4. API Versioning prefix /api/v1
  app.setGlobalPrefix('api/v1');

  // 5. Global Validation Pipe with strict whitelisting
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // 6. OpenAPI / Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('MarketLens ET API')
    .setDescription(
      'REST API for MarketLens ET — Ethiopian Market Price Intelligence Platform. Better Prices. Stronger Communities.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addCookieAuth('marketlens_token')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'MarketLens ET API Documentation',
  });

  const port = process.env.PORT || 4000;
  // Security rule: listen on 127.0.0.1 (not 0.0.0.0)
  await app.listen(port, '127.0.0.1');
  logger.log(`🚀 MarketLens ET API running on http://127.0.0.1:${port}/api/v1`);
  logger.log(`📚 Swagger documentation available at http://127.0.0.1:${port}/api/docs`);
}

bootstrap();
