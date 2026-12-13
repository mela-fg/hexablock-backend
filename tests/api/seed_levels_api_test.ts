import { expect } from 'vitest';

import { UpsertLevelUseCase } from '../../src/application/use_cases/upsert_level_use_case.js';
import { GameId } from '../../src/domain/game_id.js';
import {
  loadLevelCatalogFile,
  seedLevelsFromCatalog,
  type RawSeedLevelEntry,
  type SeedLevelsSummary,
} from '../../src/infrastructure/scripts/seed_levels.js';
import { InMemoryLevelRepository } from '../doubles/in_memory_level_repository.js';

export class SeedLevelsApiTest {
  private readonly repository = new InMemoryLevelRepository();
  private readonly upsertLevel = new UpsertLevelUseCase(this.repository);
  private catalogEntries: RawSeedLevelEntry[] = [];
  private summary: SeedLevelsSummary | null = null;

  async given_canonical_level_catalog(): Promise<void> {
    this.catalogEntries = await loadLevelCatalogFile();
  }

  async when_seeding_level_catalog(): Promise<void> {
    this.summary = await seedLevelsFromCatalog(this.upsertLevel, this.catalogEntries);
  }

  async then_all_fit_and_sort_levels_were_upserted(
    expectedFitCount: number,
    expectedSortCount: number,
  ): Promise<void> {
    const total = expectedFitCount + expectedSortCount;
    expect(this.summary).toEqual({ upserted: total, skipped: 0, total });
    expect(await this.repository.listByGame(GameId.hexaFit)).toHaveLength(expectedFitCount);
    expect(await this.repository.listByGame(GameId.hexaSort)).toHaveLength(expectedSortCount);
  }

  then_reseed_skipped_all_existing_versions(expectedTotal: number): void {
    expect(this.summary).toEqual({
      upserted: 0,
      skipped: expectedTotal,
      total: expectedTotal,
    });
  }
}
