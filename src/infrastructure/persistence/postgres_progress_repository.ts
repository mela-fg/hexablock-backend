import { setTimeout as delay } from 'node:timers/promises';

import type { IProgressRepository } from '../../application/ports/i_progress_repository.js';
import { isGameId, type GameId } from '../../domain/game_id.js';
import { ProgressRecord } from '../../domain/progress_record.js';
import { Prisma, type PlayerProgress, type PrismaClient } from '../../generated/prisma/client.js';

const maxAttempts = 5;

function toDomain(row: PlayerProgress): ProgressRecord {
  const { gameId, starsByLevel } = row;
  if (!isGameId(gameId) || !starsByLevel || typeof starsByLevel !== 'object' || Array.isArray(starsByLevel)) {
    throw new Error('Invalid stored progress');
  }

  // The domain constructor checks every star count and the score range on hydration.
  return new ProgressRecord({
    userId: row.userId,
    gameId,
    bestScore: Number(row.bestScore),
    completedLevels: row.completedLevels,
    starsByLevel: starsByLevel as Record<string, number>,
    updatedAt: row.updatedAt,
  });
}

export class PostgresProgressRepository implements IProgressRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByUser(userId: string, gameId: GameId): Promise<ProgressRecord | null> {
    const row = await this.prisma.playerProgress.findUnique({
      where: { userId_gameId: { userId, gameId } },
    });
    return row ? toDomain(row) : null;
  }

  async upsert(record: ProgressRecord): Promise<ProgressRecord> {
    const { userId, gameId } = record;
    const where = { userId_gameId: { userId, gameId } };

    for (let attempt = 1; ; attempt++) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const current = await tx.playerProgress.findUnique({ where });
          const merged = current ? toDomain(current).merge(record) : record;
          const data = {
            bestScore: BigInt(merged.bestScore),
            completedLevels: [...merged.completedLevels],
            starsByLevel: merged.starsByLevel,
            updatedAt: merged.updatedAt,
          };
          const saved = current
            ? await tx.playerProgress.update({ where, data })
            : await tx.playerProgress.create({ data: { userId, gameId, ...data } });

          return toDomain(saved);
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        // P2002 can occur when another transaction inserts the same composite key.
        const retryable = error instanceof Prisma.PrismaClientKnownRequestError
          && (error.code === 'P2034' || error.code === 'P2002');
        if (!retryable || attempt >= maxAttempts) throw error;
        await delay(10 * 2 ** (attempt - 1));
      }
    }
  }
}
