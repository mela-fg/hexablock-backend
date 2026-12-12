import { isGameId, type GameId } from './game_id.js';

export interface LevelDefinition {
  readonly [key: string]: JsonValue;
}

type JsonValue = null | boolean | number | string | readonly JsonValue[] | LevelDefinition;

const invalidJsonText = /[\u0000\uD800-\uDFFF]/u;

export function isLevelId(value: string): boolean {
  return value.trim().length > 0 && !invalidJsonText.test(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function invalidDefinition(): never {
  throw new Error('Definition must be a JSON object containing valid JSON values');
}

function copyObject(value: Record<string, unknown>, ancestors: Set<object>): LevelDefinition {
  if (Object.getOwnPropertySymbols(value).length > 0) invalidDefinition();
  return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, nested]) => {
    if (invalidJsonText.test(key)) invalidDefinition();
    return [key, copyJson(nested, ancestors)];
  })));
}

function copyJson(value: unknown, ancestors: Set<object>): JsonValue {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && !invalidJsonText.test(value)) return value;
  if (typeof value !== 'object' || ancestors.has(value)) return invalidDefinition();

  ancestors.add(value);
  try {
    if (Array.isArray(value)) return Object.freeze(Array.from(value, (item) => copyJson(item, ancestors)));
    if (isPlainObject(value)) return copyObject(value, ancestors);
    return invalidDefinition();
  } finally {
    ancestors.delete(value);
  }
}

export class LevelRecord {
  readonly gameId: GameId;
  readonly levelId: string;
  readonly version: number;
  readonly definition: LevelDefinition;

  constructor(data: { gameId: GameId; levelId: string; version: number; definition: unknown }) {
    if (!isGameId(data.gameId)) throw new Error('Invalid game ID');
    if (!isLevelId(data.levelId)) throw new Error('Invalid level ID');
    if (!Number.isSafeInteger(data.version) || data.version <= 0) {
      throw new Error('Level version must be a positive integer');
    }
    if (!isPlainObject(data.definition)) invalidDefinition();

    this.gameId = data.gameId;
    this.levelId = data.levelId;
    this.version = data.version;
    this.definition = copyObject(data.definition, new Set([data.definition]));
  }
}
