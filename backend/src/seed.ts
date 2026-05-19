import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
  const hashed = await bcrypt.hash(adminPassword, 10);
  const defaultUserPassword = await bcrypt.hash('User123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@court.local' },
    update: { password: hashed },
    create: { email: 'admin@court.local', password: hashed, role: 'ADMIN' }
  });

  await prisma.user.upsert({
    where: { email: 'assets@court.local' },
    update: { password: defaultUserPassword, role: 'RESPONSIBLE' },
    create: { email: 'assets@court.local', password: defaultUserPassword, role: 'RESPONSIBLE' }
  });

  await prisma.user.upsert({
    where: { email: 'management@court.local' },
    update: { password: defaultUserPassword, role: 'MANAGEMENT' },
    create: { email: 'management@court.local', password: defaultUserPassword, role: 'MANAGEMENT' }
  });

  const types = ['Ухвала','Клопотання','Повідомлення','Лист','Справа','Протокол'];
  for (const name of types) {
    await prisma.documentType.upsert({ where: { name }, update: {}, create: { name } });
  }

  console.log('Seed finished. Admin:', admin.email, 'password:', adminPassword);
  console.log('Additional users: assets@court.local / User123!, management@court.local / User123!');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
