import { PrismaPg } from '@prisma/adapter-pg';

import type { AppDependencies } from '../app.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { ConsoleLogger } from './logging/console_logger.js';
import { PostgresLevelRepository } from './persistence/postgres_level_repository.js';
import { PostgresProgressRepository } from './persistence/postgres_progress_repository.js';
import { PostgresScoreRepository } from './persistence/postgres_score_repository.js';
import { PostgresUserRepository } from './persistence/postgres_user_repository.js';
import { Argon2PasswordHasher } from './security/argon2_password_hasher.js';
import { JwtTokenProvider } from './security/jwt_token_provider.js';

export function createAuthDependencies(env: NodeJS.ProcessEnv): Required<AppDependencies> {
  const connectionString = env.DATABASE_URL;
  if (!connectionString?.trim()) throw new Error('DATABASE_URL is required');

  const tokens = new JwtTokenProvider(env.JWT_SECRET ?? '', Number(env.JWT_TTL_SECONDS ?? '3600'));
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  return {
    users: new PostgresUserRepository(prisma),
    progress: new PostgresProgressRepository(prisma),
    scores: new PostgresScoreRepository(prisma),
    levels: new PostgresLevelRepository(prisma),
    hasher: new Argon2PasswordHasher(),
    tokens,
    logger: new ConsoleLogger(),
  };
}
