import { PrismaPg } from '@prisma/adapter-pg';

import type { AuthDependencies } from '../app.js';
import type { IProgressRepository } from '../application/ports/i_progress_repository.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { ConsoleLogger } from './logging/console_logger.js';
import { PostgresProgressRepository } from './persistence/postgres_progress_repository.js';
import { PostgresUserRepository } from './persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from './security/argon2_password_hasher.js';
import { JwtTokenProvider } from './security/jwt_token_provider.js';

export function createAuthDependencies(env: NodeJS.ProcessEnv): AuthDependencies & { progress: IProgressRepository } {
  const connectionString = env.DATABASE_URL;
  if (!connectionString?.trim()) throw new Error('DATABASE_URL is required');

  const tokens = new JwtTokenProvider(env.JWT_SECRET ?? '', Number(env.JWT_TTL_SECONDS ?? '3600'));
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  return {
    users: new PostgresUserRepository(prisma),
    progress: new PostgresProgressRepository(prisma),
    hasher: new Argon2PasswordHasher(),
    tokens,
    logger: new ConsoleLogger(),
  };
}
