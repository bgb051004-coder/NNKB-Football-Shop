
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { assertDevelopmentDatabaseConfiguration } from './development-environment.js';

if (process.env.NODE_ENV !== 'production') {
  assertDevelopmentDatabaseConfiguration(
    process.env.DATABASE_URL,
    process.env.SHADOW_DATABASE_URL
  );
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

export default prisma;
