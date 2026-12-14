import type { LeaderboardEntry } from '../../application/models/leaderboard_entry.js';
import { leaderboardLimit, type IScoreRepository } from '../../application/ports/i_score_repository.js';
import { isGameId, type GameId } from '../../domain/game_id.js';
import { ScoreRecord } from '../../domain/score_record.js';
import type { PlayerScore, PrismaClient } from '../../generated/prisma/client.js';

function toDomain({ id, userId, gameId, levelId, score, achievedAt }: PlayerScore): ScoreRecord {
  if (!isGameId(gameId)) throw new Error('Invalid stored score game ID');

  return new ScoreRecord({ id, userId, gameId, levelId: levelId ?? undefined, score: Number(score), achievedAt });
}

export class PostgresScoreRepository implements IScoreRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save({ id, userId, gameId, levelId, score, achievedAt }: ScoreRecord): Promise<ScoreRecord> {
    const row = await this.prisma.playerScore.create({
      data: { id, userId, gameId, levelId: levelId ?? null, score: BigInt(score), achievedAt },
    });
    return toDomain(row);
  }

  async query(gameId: GameId, levelId?: string): Promise<LeaderboardEntry[]> {
    const rows = await this.prisma.playerScore.findMany({
      where: levelId === undefined ? { gameId } : { gameId, levelId },
      orderBy: [{ score: 'desc' }, { achievedAt: 'asc' }, { id: 'asc' }],
      take: leaderboardLimit,
      include: { user: { select: { username: true } } },
    });
    return rows.map((row) => ({ record: toDomain(row), username: row.user.username }));
  }
}
