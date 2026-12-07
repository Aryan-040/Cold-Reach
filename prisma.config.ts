import 'dotenv/config';
import { defineConfig as ormConfig, postgres18, postgresDriver } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

/**
 * Prisma configuration for Cold Email Tool
 * 
 * This configures Prisma ORM to connect to Neon PostgreSQL database.
 * Neon is a serverless PostgreSQL platform that provides:
 * - Automatic connection pooling
 * - Instant database provisioning
 * - Serverless scale to zero
 * 
 * Requirements Reference: 7.1 - THE system SHALL use Prisma ORM connected to Neon PostgreSQL database
 */
export default definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: "./src/prisma/contract.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      // Connection string is loaded from DATABASE_URL environment variable
      // For Neon PostgreSQL, the connection string format is:
      // postgresql://[user]:[password]@[endpoint].neon.tech/[database]?sslmode=require
      connection: process.env['DATABASE_URL']!,
    },
  }),
});
