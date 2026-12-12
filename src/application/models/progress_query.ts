import type { GameId } from '../../domain/game_id.js';

export interface ProgressQuery {
  readonly userId: string;
  readonly gameId: GameId;
}
