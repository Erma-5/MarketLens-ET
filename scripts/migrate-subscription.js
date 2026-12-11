const { PrismaClient } = require('@prisma/client');

async function migrate() {
  const prisma = new PrismaClient();
  try {
    console.log('Connecting to database...');
    await prisma.$connect();
    console.log('Connected! Creating SubscriptionPlan table...');

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`SubscriptionPlan\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`name\` VARCHAR(191) NOT NULL,
        \`price\` DECIMAL(10, 2) NOT NULL,
        \`currency\` VARCHAR(191) NOT NULL DEFAULT 'ETB',
        \`durationDays\` INT NOT NULL DEFAULT 30,
        \`isActive\` BOOLEAN NOT NULL DEFAULT true,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        INDEX \`SubscriptionPlan_isActive_idx\` (\`isActive\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    console.log('Creating Subscription table...');
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`Subscription\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`userId\` VARCHAR(191) NOT NULL,
        \`planId\` VARCHAR(191) NOT NULL,
        \`status\` ENUM('ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING') NOT NULL DEFAULT 'PENDING',
        \`amount\` DECIMAL(10, 2) NOT NULL,
        \`currency\` VARCHAR(191) NOT NULL DEFAULT 'ETB',
        \`startedAt\` DATETIME(3) NULL,
        \`expiresAt\` DATETIME(3) NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        INDEX \`Subscription_userId_idx\` (\`userId\`),
        INDEX \`Subscription_planId_idx\` (\`planId\`),
        INDEX \`Subscription_status_idx\` (\`status\`),
        INDEX \`Subscription_expiresAt_idx\` (\`expiresAt\`),
        CONSTRAINT \`Subscription_userId_fkey\` FOREIGN KEY (\`userId\`) REFERENCES \`User\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`Subscription_planId_fkey\` FOREIGN KEY (\`planId\`) REFERENCES \`SubscriptionPlan\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    console.log('Creating Payment table...');
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`Payment\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`userId\` VARCHAR(191) NOT NULL,
        \`subscriptionId\` VARCHAR(191) NULL,
        \`merchantReference\` VARCHAR(191) NOT NULL,
        \`chapaReference\` VARCHAR(191) NULL,
        \`amount\` DECIMAL(10, 2) NOT NULL,
        \`currency\` VARCHAR(191) NOT NULL DEFAULT 'ETB',
        \`paymentMethod\` VARCHAR(191) NULL,
        \`status\` ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
        \`verifiedAt\` DATETIME(3) NULL,
        \`metadata\` JSON NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        UNIQUE INDEX \`Payment_merchantReference_key\` (\`merchantReference\`),
        PRIMARY KEY (\`id\`),
        INDEX \`Payment_userId_idx\` (\`userId\`),
        INDEX \`Payment_subscriptionId_idx\` (\`subscriptionId\`),
        INDEX \`Payment_merchantReference_idx\` (\`merchantReference\`),
        INDEX \`Payment_status_idx\` (\`status\`),
        CONSTRAINT \`Payment_userId_fkey\` FOREIGN KEY (\`userId\`) REFERENCES \`User\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`Payment_subscriptionId_fkey\` FOREIGN KEY (\`subscriptionId\` ) REFERENCES \`Subscription\` (\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    console.log('Tables created successfully!');

    // Seed default 200 ETB plan
    const defaultPlan = await prisma.$executeRawUnsafe(`
      INSERT INTO \`SubscriptionPlan\` (\`id\`, \`name\`, \`price\`, \`currency\`, \`durationDays\`, \`isActive\`, \`createdAt\`, \`updatedAt\`)
      VALUES ('plan-premium-monthly', 'MarketLens ET Premium Access', 200.00, 'ETB', 30, true, NOW(), NOW())
      ON DUPLICATE KEY UPDATE \`price\` = 200.00, \`currency\` = 'ETB', \`durationDays\` = 30, \`isActive\` = true;
    `);
    console.log('Default 200 ETB plan seeded:', defaultPlan);

  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

migrate();

