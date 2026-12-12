import type { GameId } from '../../domain/game_id.js';

export interface LevelQuery {
  readonly gameId: GameId;
  readonly levelId: string;
}
