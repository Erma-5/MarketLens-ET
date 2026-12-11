import { PrismaClient, Role, AccountStatus, ReportStatus, MeasurementType } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

// In development seed script, we generate a known hash. For maximum compatibility with Argon2/bcrypt or PBKDF2:
// We use a deterministic dev hash format that matches our auth service
function hashDevPassword(password: string): string {
  // SHA-256 with fixed salt for demo seed data only; auth service supports argon2 / pbkdf2
  const salt = 'marketlens_dev_salt';
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
}

async function main() {
  console.log('🌱 Starting MarketLens ET database seed...');

  // 1. Seed Measurement Units
  console.log('Inserting measurement units...');
  const unitKg = await prisma.measurementUnit.upsert({
    where: { id: 'u-kg-001' },
    update: {},
    create: {
      id: 'u-kg-001',
      name: 'Kilogram',
      symbol: 'kg',
      measurementType: MeasurementType.MASS,
      conversionToBase: 1.0,
      isActive: true,
    },
  });

  const unitGram = await prisma.measurementUnit.upsert({
    where: { id: 'u-g-002' },
    update: {},
    create: {
      id: 'u-g-002',
      name: 'Gram',
      symbol: 'g',
      measurementType: MeasurementType.MASS,
      conversionToBase: 0.001,
      isActive: true,
    },
  });

  const unitQuintal = await prisma.measurementUnit.upsert({
    where: { id: 'u-q-003' },
    update: {},
    create: {
      id: 'u-q-003',
      name: 'Quintal (100kg)',
      symbol: 'quintal',
      measurementType: MeasurementType.MASS,
      conversionToBase: 100.0,
      isActive: true,
    },
  });

  const unitLitre = await prisma.measurementUnit.upsert({
    where: { id: 'u-l-004' },
    update: {},
    create: {
      id: 'u-l-004',
      name: 'Litre',
      symbol: 'L',
      measurementType: MeasurementType.VOLUME,
      conversionToBase: 1.0,
      isActive: true,
    },
  });

  const unitMl = await prisma.measurementUnit.upsert({
    where: { id: 'u-ml-005' },
    update: {},
    create: {
      id: 'u-ml-005',
      name: 'Millilitre',
      symbol: 'ml',
      measurementType: MeasurementType.VOLUME,
      conversionToBase: 0.001,
      isActive: true,
    },
  });

  const unitPiece = await prisma.measurementUnit.upsert({
    where: { id: 'u-pc-006' },
    update: {},
    create: {
      id: 'u-pc-006',
      name: 'Piece',
      symbol: 'piece',
      measurementType: MeasurementType.COUNT,
      conversionToBase: 1.0,
      isActive: true,
    },
  });

  // 2. Seed Product Categories
  console.log('Inserting product categories...');
  const catVegetables = await prisma.productCategory.upsert({
    where: { slug: 'vegetables' },
    update: {},
    create: {
      id: 'cat-veg-001',
      name: 'Fresh Vegetables',
      slug: 'vegetables',
      description: 'Locally grown fresh produce and vegetables',
    },
  });

  const catGrains = await prisma.productCategory.upsert({
    where: { slug: 'grains-staples' },
    update: {},
    create: {
      id: 'cat-grain-002',
      name: 'Grains & Staples',
      slug: 'grains-staples',
      description: 'Teff, wheat, maize, flours, and dry pulses',
    },
  });

  const catOils = await prisma.productCategory.upsert({
    where: { slug: 'cooking-oils' },
    update: {},
    create: {
      id: 'cat-oil-003',
      name: 'Edible Oils & Condiments',
      slug: 'cooking-oils',
      description: 'Vegetable cooking oils, sunflower oil, and palm oil',
    },
  });

  const catFruits = await prisma.productCategory.upsert({
    where: { slug: 'fruits' },
    update: {},
    create: {
      id: 'cat-fruit-004',
      name: 'Fresh Fruits',
      slug: 'fruits',
      description: 'Locally harvested tropical and highland fruits',
    },
  });

  // 3. Seed Products
  console.log('Inserting products...');
  const prodTomatoes = await prisma.product.upsert({
    where: { slug: 'tomatoes' },
    update: {},
    create: {
      id: 'prod-tom-001',
      name: 'Tomatoes (ቲማቲም)',
      slug: 'tomatoes',
      categoryId: catVegetables.id,
      canonicalUnitId: unitKg.id,
      description: 'Fresh red ripe salad and cooking tomatoes',
      isActive: true,
    },
  });

  const prodOnions = await prisma.product.upsert({
    where: { slug: 'red-onions' },
    update: {},
    create: {
      id: 'prod-on-002',
      name: 'Red Onions (ቀይ ሽንኩርት)',
      slug: 'red-onions',
      categoryId: catVegetables.id,
      canonicalUnitId: unitKg.id,
      description: 'Standard domestic Ethiopian red onions',
      isActive: true,
    },
  });

  const prodPotatoes = await prisma.product.upsert({
    where: { slug: 'potatoes' },
    update: {},
    create: {
      id: 'prod-pot-003',
      name: 'Potatoes (ድንች)',
      slug: 'potatoes',
      categoryId: catVegetables.id,
      canonicalUnitId: unitKg.id,
      description: 'Fresh local highland table potatoes',
      isActive: true,
    },
  });

  const prodTeff = await prisma.product.upsert({
    where: { slug: 'white-teff' },
    update: {},
    create: {
      id: 'prod-teff-004',
      name: 'White Teff (ነጭ ጤፍ)',
      slug: 'white-teff',
      categoryId: catGrains.id,
      canonicalUnitId: unitKg.id,
      description: 'Premium Magna/white grade teff grain',
      isActive: true,
    },
  });

  const prodOil = await prisma.product.upsert({
    where: { slug: 'sunflower-cooking-oil' },
    update: {},
    create: {
      id: 'prod-oil-005',
      name: 'Sunflower Cooking Oil (የሱፍ ዘይት)',
      slug: 'sunflower-cooking-oil',
      categoryId: catOils.id,
      canonicalUnitId: unitLitre.id,
      description: 'Refined sunflower edible cooking oil',
      isActive: true,
    },
  });

  const prodBananas = await prisma.product.upsert({
    where: { slug: 'arba-minch-bananas' },
    update: {},
    create: {
      id: 'prod-ban-006',
      name: 'Arba Minch Bananas (ሙዝ)',
      slug: 'arba-minch-bananas',
      categoryId: catFruits.id,
      canonicalUnitId: unitKg.id,
      description: 'Famous sweet Arba Minch Cavendish bananas',
      isActive: true,
    },
  });

  // 4. Seed Markets in Arba Minch
  console.log('Inserting markets...');
  const mktSikela = await prisma.market.upsert({
    where: { slug: 'sikela-market' },
    update: {},
    create: {
      id: 'mkt-sik-001',
      name: 'Sikela Central Market',
      slug: 'sikela-market',
      city: 'Arba Minch',
      region: 'Gamo Zone, South Ethiopia',
      description: 'Major bustling commercial market hub in downtown Sikela sub-city',
      latitude: 6.0352,
      longitude: 37.5518,
      isActive: true,
    },
  });

  const mktSecha = await prisma.market.upsert({
    where: { slug: 'secha-market' },
    update: {},
    create: {
      id: 'mkt-sec-002',
      name: 'Secha Highland Market',
      slug: 'secha-market',
      city: 'Arba Minch',
      region: 'Gamo Zone, South Ethiopia',
      description: 'Upper town market serving residential neighborhoods and surrounding villages',
      latitude: 6.0210,
      longitude: 37.5621,
      isActive: true,
    },
  });

  const mktLimat = await prisma.market.upsert({
    where: { slug: 'limat-market' },
    update: {},
    create: {
      id: 'mkt-lim-003',
      name: 'Limat Farmers Market',
      slug: 'limat-market',
      city: 'Arba Minch',
      region: 'Gamo Zone, South Ethiopia',
      description: 'Direct cooperative market where local farmers bring morning harvests',
      latitude: 6.0415,
      longitude: 37.5401,
      isActive: true,
    },
  });

  const mktNechSar = await prisma.market.upsert({
    where: { slug: 'nech-sar-market' },
    update: {},
    create: {
      id: 'mkt-nech-004',
      name: 'Nech Sar Outpost Market',
      slug: 'nech-sar-market',
      city: 'Arba Minch',
      region: 'Gamo Zone, South Ethiopia',
      description: 'Perimeter neighborhood open market near the national park road',
      latitude: 6.0125,
      longitude: 37.5750,
      isActive: true,
    },
  });

  // 5. Seed Users
  console.log('Inserting demo users...');
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@marketlens.et' },
    update: {},
    create: {
      id: 'usr-admin-001',
      displayName: 'Abebe Admin',
      email: 'admin@marketlens.et',
      passwordHash: hashDevPassword('Admin@12345'),
      role: Role.ADMIN,
      accountStatus: AccountStatus.ACTIVE,
    },
  });

  const modUser = await prisma.user.upsert({
    where: { email: 'moderator@marketlens.et' },
    update: {},
    create: {
      id: 'usr-mod-002',
      displayName: 'Bethlehem Moderator',
      email: 'moderator@marketlens.et',
      passwordHash: hashDevPassword('Mod@12345'),
      role: Role.MODERATOR,
      accountStatus: AccountStatus.ACTIVE,
    },
  });

  const userTadesse = await prisma.user.upsert({
    where: { email: 'tadesse@marketlens.et' },
    update: {},
    create: {
      id: 'usr-usr-003',
      displayName: 'Tadesse Contributor',
      email: 'tadesse@marketlens.et',
      passwordHash: hashDevPassword('User@12345'),
      role: Role.USER,
      accountStatus: AccountStatus.ACTIVE,
    },
  });

  const userChaltu = await prisma.user.upsert({
    where: { email: 'chaltu@marketlens.et' },
    update: {},
    create: {
      id: 'usr-usr-004',
      displayName: 'Chaltu Market Vendor',
      email: 'chaltu@marketlens.et',
      passwordHash: hashDevPassword('User@12345'),
      role: Role.USER,
      accountStatus: AccountStatus.ACTIVE,
    },
  });

  // 6. Seed Illustrative Price Reports
  console.log('Inserting sample price reports...');
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  const sampleReports = [
    // Sikela Market - Tomatoes (Approved)
    {
      id: 'rep-tom-001',
      productId: prodTomatoes.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 50.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 50.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(1),
      notes: 'Morning purchase near west gate stall #12',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(1),
    },
    {
      id: 'rep-tom-002',
      productId: prodTomatoes.id,
      marketId: mktSikela.id,
      contributorId: userChaltu.id,
      originalPrice: 55.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 55.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(2),
      notes: 'Medium sized ripe tomatoes',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(2),
    },
    {
      // Submitting in grams: 500g for 26 ETB => 52 ETB/kg normalized
      id: 'rep-tom-003',
      productId: prodTomatoes.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 26.0,
      originalUnitId: unitGram.id,
      normalizedPrice: 52.0,
      normalizedUnitId: unitKg.id,
      quantity: 500.0,
      observationDate: daysAgo(3),
      notes: 'Half kilo bag purchase',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(3),
    },
    // Secha Market - Tomatoes (Approved)
    {
      id: 'rep-tom-004',
      productId: prodTomatoes.id,
      marketId: mktSecha.id,
      contributorId: userChaltu.id,
      originalPrice: 60.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 60.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(2),
      notes: 'Higher price due to transport to upper town',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(2),
    },
    {
      id: 'rep-tom-005',
      productId: prodTomatoes.id,
      marketId: mktSecha.id,
      contributorId: userTadesse.id,
      originalPrice: 58.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 58.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(4),
      notes: 'Evening market rate',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(4),
    },
    // Limat Market - Tomatoes (Approved)
    {
      id: 'rep-tom-006',
      productId: prodTomatoes.id,
      marketId: mktLimat.id,
      contributorId: userChaltu.id,
      originalPrice: 45.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 45.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(1),
      notes: 'Direct from farmers cooperative truck',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(1),
    },
    // Onions - Sikela (Approved)
    {
      id: 'rep-on-001',
      productId: prodOnions.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 75.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 75.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(2),
      notes: 'Medium clean red onions',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(2),
    },
    {
      id: 'rep-on-002',
      productId: prodOnions.id,
      marketId: mktSecha.id,
      contributorId: userChaltu.id,
      originalPrice: 85.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 85.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(3),
      notes: 'Retail basket price',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(3),
    },
    // Sunflower Oil - Litre observations
    {
      id: 'rep-oil-001',
      productId: prodOil.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 320.0,
      originalUnitId: unitLitre.id,
      normalizedPrice: 320.0,
      normalizedUnitId: unitLitre.id,
      quantity: 1.0,
      observationDate: daysAgo(2),
      notes: '1 Litre sealed bottle',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(2),
    },
    // Arba Minch Bananas
    {
      id: 'rep-ban-001',
      productId: prodBananas.id,
      marketId: mktSikela.id,
      contributorId: userChaltu.id,
      originalPrice: 35.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 35.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(1),
      notes: 'Fresh cluster from local grove',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(1),
    },
    // White Teff
    {
      id: 'rep-teff-001',
      productId: prodTeff.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 110.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 110.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(3),
      notes: 'First grade cleaned white teff',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(3),
    },
    // PENDING report for moderator testing
    {
      id: 'rep-pend-001',
      productId: prodTomatoes.id,
      marketId: mktNechSar.id,
      contributorId: userTadesse.id,
      originalPrice: 48.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 48.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(0),
      notes: 'Freshly observed this morning at roadside stall',
      status: ReportStatus.PENDING,
    },
    // REJECTED report with moderation reason
    {
      id: 'rep-rej-001',
      productId: prodTomatoes.id,
      marketId: mktSikela.id,
      contributorId: userTadesse.id,
      originalPrice: 5.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 5.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(5),
      notes: '5 birr for a kilo',
      status: ReportStatus.REJECTED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(5),
      moderationReason: 'Impossible price anomaly: below 10% of market floor rate. Suspected typo.',
    },
    // NEEDS_CORRECTION report
    {
      id: 'rep-cor-001',
      productId: prodOil.id,
      marketId: mktSecha.id,
      contributorId: userTadesse.id,
      originalPrice: 32.0,
      originalUnitId: unitLitre.id,
      normalizedPrice: 32.0,
      normalizedUnitId: unitLitre.id,
      quantity: 1.0,
      observationDate: daysAgo(6),
      notes: 'Cooking oil',
      status: ReportStatus.NEEDS_CORRECTION,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(6),
      moderationReason: 'Please verify if price was 320 ETB or if volume was 100ml rather than 1 Litre.',
    },
    // OUTDATED report (25 days ago) to test outdated badge
    {
      id: 'rep-old-001',
      productId: prodPotatoes.id,
      marketId: mktNechSar.id,
      contributorId: userChaltu.id,
      originalPrice: 30.0,
      originalUnitId: unitKg.id,
      normalizedPrice: 30.0,
      normalizedUnitId: unitKg.id,
      quantity: 1.0,
      observationDate: daysAgo(25),
      notes: 'Old stock observation',
      status: ReportStatus.APPROVED,
      moderatedById: modUser.id,
      moderatedAt: daysAgo(24),
    },
  ];

  for (const report of sampleReports) {
    await prisma.priceReport.upsert({
      where: { id: report.id },
      update: {},
      create: report,
    });
  }

  // 6.5 Seed Default Subscription Plan & Demo Active Subscription
  console.log('Inserting subscription plans...');
  const premiumPlan = await prisma.subscriptionPlan.upsert({
    where: { id: 'plan-premium-monthly' },
    update: { price: 200.0, currency: 'ETB', durationDays: 30, isActive: true },
    create: {
      id: 'plan-premium-monthly',
      name: 'MarketLens ET Premium Access',
      price: 200.0,
      currency: 'ETB',
      durationDays: 30,
      isActive: true,
    },
  });

  // Ensure chaltu has an active subscription for testing subscribed user access
  await prisma.subscription.upsert({
    where: { id: 'sub-chaltu-001' },
    update: {
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    create: {
      id: 'sub-chaltu-001',
      userId: userChaltu.id,
      planId: premiumPlan.id,
      status: 'ACTIVE',
      amount: 200.0,
      currency: 'ETB',
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // 7. Seed Initial Audit Log
  console.log('Inserting initial audit log...');
  await prisma.auditLog.create({
    data: {
      action: 'SYSTEM_INITIALIZATION',
      entityType: 'PLATFORM',
      entityId: 'marketlens-et',
      actorId: adminUser.id,
      metadata: {
        note: 'Initial platform bootstrap with illustrative Arba Minch market catalogs.',
        environment: 'development',
      },
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log('---------------------------------------------------------');
  console.log('Demo Credentials (DEVELOPMENT ENVIRONMENT ONLY):');
  console.log('  Admin:       admin@marketlens.et      / Admin@12345');
  console.log('  Moderator:   moderator@marketlens.et  / Mod@12345');
  console.log('  Contributor: tadesse@marketlens.et    / User@12345');
  console.log('  Vendor:      chaltu@marketlens.et     / User@12345');
  console.log('---------------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
