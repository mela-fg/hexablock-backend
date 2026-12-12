import type { GameId } from '../../domain/game_id.js';

export interface LeaderboardQuery {
  readonly gameId: GameId;
  readonly levelId?: string;
}
