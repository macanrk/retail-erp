import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // create admin user
  const pass = await bcrypt.hash('password123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: { name: 'Admin', email: 'admin@example.com', password: pass, role: 'admin' },
  });

  const s1 = await prisma.store.create({
    data: {
      name: 'Downtown Store',
      code: 'DT-001',
      city: 'San Francisco',
      state: 'CA',
      phone: '+1-415-555-0100',
      manager: 'Alice Manager',
      email: 'alice@example.com'
    }
  });

  const d1 = await prisma.device.create({
    data: { storeId: s1.id, name: 'POS Terminal 1', type: 'POS', model: 'Verifone V2', status: 'online' }
  });

  const t1 = await prisma.ticket.create({
    data: { storeId: s1.id, deviceId: d1.id, title: 'Card reader intermittent', description: 'Card reader disconnects', priority: 'high', status: 'open', createdBy: admin.id }
  });

  console.log({ admin, s1, d1, t1 });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
