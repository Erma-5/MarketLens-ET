const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('Running HeroImage table migration...');

  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS \`HeroImage\` (
      \`id\` VARCHAR(191) NOT NULL PRIMARY KEY,
      \`imageUrl\` LONGTEXT NOT NULL,
      \`title\` VARCHAR(255) NULL,
      \`order\` INT NOT NULL DEFAULT 0,
      \`isActive\` BOOLEAN NOT NULL DEFAULT TRUE,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX \`HeroImage_order_idx\` (\`order\`),
      INDEX \`HeroImage_isActive_idx\` (\`isActive\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  await prisma.$executeRawUnsafe(createTableQuery);
  console.log('HeroImage table created/verified successfully.');

  // Check if any hero images exist
  const count = await prisma.$queryRawUnsafe('SELECT COUNT(*) as cnt FROM `HeroImage`');
  const total = Number(count[0]?.cnt || 0);

  if (total === 0) {
    console.log('Seeding default hero images...');
    const defaults = [
      {
        id: 'hero-img-1',
        imageUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80',
        title: 'Fresh Vegetables at Local Market',
        order: 1,
      },
      {
        id: 'hero-img-2',
        imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
        title: 'Fresh Tomatoes and Green Produce',
        order: 2,
      },
      {
        id: 'hero-img-3',
        imageUrl: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=600&q=80',
        title: 'Vibrant Regional Marketplace Hub',
        order: 3,
      },
      {
        id: 'hero-img-4',
        imageUrl: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=600&q=80',
        title: 'Ethiopian Grains, Spices & Staples',
        order: 4,
      },
    ];

    for (const img of defaults) {
      await prisma.$executeRawUnsafe(
        'INSERT INTO `HeroImage` (`id`, `imageUrl`, `title`, `order`, `isActive`, `createdAt`, `updatedAt`) VALUES (?, ?, ?, ?, TRUE, NOW(), NOW())',
        img.id,
        img.imageUrl,
        img.title,
        img.order
      );
    }
    console.log('Seeded 4 default hero images.');
  } else {
    console.log(`HeroImage table already contains ${total} image(s).`);
  }

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

