const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('Running Payment table migration for manual receipts...');
  
  // 1. Add receiptUrl, notes, rejectionReason, verifiedBy to Payment table if they do not exist
  const alterQueries = [
    `ALTER TABLE \`Payment\` ADD COLUMN \`receiptUrl\` VARCHAR(512) NULL AFTER \`paymentMethod\``,
    `ALTER TABLE \`Payment\` ADD COLUMN \`notes\` TEXT NULL AFTER \`receiptUrl\``,
    `ALTER TABLE \`Payment\` ADD COLUMN \`rejectionReason\` TEXT NULL AFTER \`notes\``,
    `ALTER TABLE \`Payment\` ADD COLUMN \`verifiedById\` VARCHAR(191) NULL AFTER \`verifiedAt\``,
  ];

  for (const q of alterQueries) {
    try {
      await prisma.$executeRawUnsafe(q);
      console.log('Executed:', q);
    } catch (err) {
      if (err.message.includes('Duplicate column')) {
        console.log('Column already exists, skipping.');
      } else {
        console.warn('Query warning:', err.message);
      }
    }
  }

  // 2. Expand Payment status enum to include REJECTED if needed
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE \`Payment\` MODIFY COLUMN \`status\` ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED', 'REJECTED') NOT NULL DEFAULT 'PENDING'`);
    console.log('Updated Payment status ENUM to include REJECTED.');
  } catch (err) {
    console.warn('Status ENUM warning:', err.message);
  }

  // 3. Expand Subscription status enum to include REJECTED if needed
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE \`Subscription\` MODIFY COLUMN \`status\` ENUM('ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING', 'REJECTED') NOT NULL DEFAULT 'PENDING'`);
    console.log('Updated Subscription status ENUM to include REJECTED.');
  } catch (err) {
    console.warn('Subscription ENUM warning:', err.message);
  }

  console.log('Migration completed successfully.');
  await prisma.$disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

