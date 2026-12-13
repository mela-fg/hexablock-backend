import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';

import type { IUseCase } from '../../application/i_use_case.js';
import { LevelVersionConflictError } from '../../application/ports/i_level_repository.js';
import { UpsertLevelUseCase } from '../../application/use_cases/upsert_level_use_case.js';
import { isGameId } from '../../domain/game_id.js';
import { LevelRecord } from '../../domain/level_record.js';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PostgresLevelRepository } from '../persistence/postgres_level_repository.js';

export interface SeedLevelsSummary {
  readonly upserted: number;
  readonly skipped: number;
  readonly total: number;
}

export interface RawSeedLevelEntry {
  readonly gameId: unknown;
  readonly levelId: unknown;
  readonly version: unknown;
  readonly definition: unknown;
}

const currentDir = dirname(fileURLToPath(import.meta.url));
export const defaultCatalogPath = resolve(
  currentDir,
  '../../../prisma/seed_levels_catalog.json',
);

export async function loadLevelCatalogFile(
  filePath: string = defaultCatalogPath,
): Promise<RawSeedLevelEntry[]> {
  const rawText = await readFile(filePath, 'utf8');
  const parsed: unknown = JSON.parse(rawText);
  if (!Array.isArray(parsed)) {
    throw new Error('Level seed catalog must be a JSON array');
  }
  return parsed as RawSeedLevelEntry[];
}

/**
 * Idempotently seeds [LevelRecord] entries through [UpsertLevelUseCase].
 * Existing levels at the same or newer version are skipped cleanly.
 */
export async function seedLevelsFromCatalog(
  upsertLevel: IUseCase<LevelRecord, LevelRecord>,
  entries: readonly RawSeedLevelEntry[],
): Promise<SeedLevelsSummary> {
  let upserted = 0;
  let skipped = 0;

  for (const entry of entries) {
    if (
      typeof entry.gameId !== 'string' ||
      !isGameId(entry.gameId) ||
      typeof entry.levelId !== 'string' ||
      typeof entry.version !== 'number'
    ) {
      throw new Error(`Invalid seed level entry: ${JSON.stringify(entry.levelId)}`);
    }

    const record = new LevelRecord({
      gameId: entry.gameId,
      levelId: entry.levelId,
      version: entry.version,
      definition: entry.definition,
    });

    try {
      await upsertLevel.execute(record);
      upserted += 1;
    } catch (error) {
      if (error instanceof LevelVersionConflictError) {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  return { upserted, skipped, total: entries.length };
}

async function runCli(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString?.trim()) {
    throw new Error('DATABASE_URL is required to seed level definitions');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const repository = new PostgresLevelRepository(prisma);
    const upsertLevel = new UpsertLevelUseCase(repository);
    const entries = await loadLevelCatalogFile();
    const summary = await seedLevelsFromCatalog(upsertLevel, entries);
    console.log(
      `Seeded level catalog: ${summary.upserted} upserted, ${summary.skipped} skipped (${summary.total} total)`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  runCli().catch((error: unknown) => {
    console.error('Failed to seed level catalog:', error);
    process.exitCode = 1;
  });
}
