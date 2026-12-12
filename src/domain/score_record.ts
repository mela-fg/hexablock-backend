import { isGameId, type GameId } from './game_id.js';

export interface ScoreRecordData {
  readonly id: string;
  readonly userId: string;
  readonly gameId: GameId;
  readonly levelId?: string;
  readonly score: number;
  readonly achievedAt: Date;
}

export function isScoreLevelId(value: string): boolean {
  return value.trim().length > 0 && !value.includes('\0');
}

export class ScoreRecord implements ScoreRecordData {
  readonly id: string;
  readonly userId: string;
  readonly gameId: GameId;
  readonly levelId?: string;
  readonly score: number;
  readonly #achievedAtMs: number;

  constructor({ id, userId, gameId, levelId, score, achievedAt }: ScoreRecordData) {
    if (!id.trim() || !userId.trim()) throw new Error('Score ID and user ID are required');
    if (!isGameId(gameId)) throw new Error('Invalid game ID');
    if (levelId !== undefined && !isScoreLevelId(levelId)) throw new Error('Invalid level ID');
    if (!Number.isSafeInteger(score) || score < 0) throw new Error('Score must be a non-negative integer');

    const achievedAtMs = achievedAt.getTime();
    if (!Number.isFinite(achievedAtMs)) throw new Error('Invalid score date');

    this.id = id;
    this.userId = userId;
    this.gameId = gameId;
    this.levelId = levelId;
    this.score = score;
    this.#achievedAtMs = achievedAtMs;
  }

  get achievedAt(): Date {
    return new Date(this.#achievedAtMs);
  }
}
