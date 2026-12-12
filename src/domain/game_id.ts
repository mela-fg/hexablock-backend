export const GameId = {
  hexaLines: 'hexa-lines',
  hexaFit: 'hexa-fit',
  hexaSort: 'hexa-sort',
  hexaMerge: 'hexa-merge',
} as const;

export type GameId = (typeof GameId)[keyof typeof GameId];

const gameIds: ReadonlySet<string> = new Set(Object.values(GameId));

export function isGameId(value: unknown): value is GameId {
  return typeof value === 'string' && gameIds.has(value);
}
