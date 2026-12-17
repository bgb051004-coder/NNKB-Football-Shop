import { defineConfig } from 'prisma/config';
import {
  assertPrismaDevelopmentConfirmation,
  loadDevelopmentEnvironment,
} from './src/config/development-environment.js';

const isMigrationCommand = process.argv[2] === 'migrate';
const identity = loadDevelopmentEnvironment({
  requireShadowDatabase: isMigrationCommand,
});
assertPrismaDevelopmentConfirmation(
  identity,
  process.env.NNKB_PRISMA_DEV_CONFIRMATION
);

const datasource = {
  url: process.env.DATABASE_URL,
};
if (process.env.SHADOW_DATABASE_URL !== undefined) {
  datasource.shadowDatabaseUrl = process.env.SHADOW_DATABASE_URL;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource,
});