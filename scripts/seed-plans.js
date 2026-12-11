const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const plans = [
  { id: 'plan-monthly', name: 'Monthly Subscription', price: 200, currency: 'ETB', durationDays: 30, isActive: true },
  { id: 'plan-3-months', name: 'Three-Month Subscription', price: 550, currency: 'ETB', durationDays: 90, isActive: true },
  { id: 'plan-6-months', name: 'Six-Month Subscription', price: 1000, currency: 'ETB', durationDays: 180, isActive: true },
  { id: 'plan-annual', name: 'Annual Subscription', price: 1800, currency: 'ETB', durationDays: 365, isActive: true }
];

async function seed() {
  for (const p of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { id: p.id },
      update: { name: p.name, price: p.price, durationDays: p.durationDays, isActive: p.isActive },
      create: p
    });
  }
  const all = await prisma.subscriptionPlan.findMany();
  console.log('Seeded plans count:', all.length);
  for (const item of all) {
    console.log(` - ${item.name} (${item.durationDays} days): ${item.price} ${item.currency}`);
  }
  await prisma.$disconnect();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});

