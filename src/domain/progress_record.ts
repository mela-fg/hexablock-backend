import { isGameId, type GameId } from './game_id.js';

export interface ProgressRecordData {
  readonly userId: string;
  readonly gameId: GameId;
  readonly bestScore: number;
  readonly completedLevels: readonly string[];
  readonly starsByLevel: Readonly<Record<string, number>>;
  readonly updatedAt: Date;
}

function isNonNegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export class ProgressRecord implements ProgressRecordData {
  readonly userId: string;
  readonly gameId: GameId;
  readonly bestScore: number;
  readonly completedLevels: readonly string[];
  readonly starsByLevel: Readonly<Record<string, number>>;
  private readonly updatedAtMs: number;

  constructor(data: ProgressRecordData) {
    if (!data.userId.trim()) throw new Error('User ID is required');
    if (!isGameId(data.gameId)) throw new Error('Invalid game ID');
    if (!isNonNegativeInteger(data.bestScore)) {
      throw new Error('Best score must be a non-negative integer');
    }

    const stars = Object.entries(data.starsByLevel);
    if (data.completedLevels.some((level) => !level.trim()) || stars.some(([level]) => !level.trim())) {
      throw new Error('Level ID is required');
    }
    if (stars.some(([, count]) => !isNonNegativeInteger(count))) {
      throw new Error('Stars must be a non-negative integer');
    }

    const updatedAtMs = data.updatedAt.getTime();
    if (!Number.isFinite(updatedAtMs)) throw new Error('Invalid progress update date');

    this.userId = data.userId;
    this.gameId = data.gameId;
    this.bestScore = data.bestScore;
    this.completedLevels = Object.freeze([...new Set(data.completedLevels)]);
    this.starsByLevel = Object.freeze(Object.fromEntries(stars));
    this.updatedAtMs = updatedAtMs;
  }

  get updatedAt(): Date {
    return new Date(this.updatedAtMs);
  }

  merge(incoming: ProgressRecord): ProgressRecord {
    if (this.userId !== incoming.userId || this.gameId !== incoming.gameId) {
      throw new Error('Progress records must belong to the same user and game');
    }

    const stars = new Map(Object.entries(this.starsByLevel));
    for (const [levelId, count] of Object.entries(incoming.starsByLevel)) {
      stars.set(levelId, Math.max(stars.get(levelId) ?? 0, count));
    }

    return new ProgressRecord({
      userId: this.userId,
      gameId: this.gameId,
      bestScore: Math.max(this.bestScore, incoming.bestScore),
      completedLevels: [...this.completedLevels, ...incoming.completedLevels],
      starsByLevel: Object.fromEntries(stars),
      updatedAt: new Date(Math.max(this.updatedAtMs, incoming.updatedAtMs)),
    });
  }
}
