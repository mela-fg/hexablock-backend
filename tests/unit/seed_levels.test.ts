import { describe, it } from 'vitest';

import { SeedLevelsApiTest } from '../api/seed_levels_api_test.js';

describe('Level catalog seeder', () => {
  it('should_upsert_all_canonical_fit_and_sort_levels_when_catalog_is_empty', async () => {
    // Given
    const api = new SeedLevelsApiTest();
    await api.given_canonical_level_catalog();

    // When
    await api.when_seeding_level_catalog();

    // Then
    await api.then_all_fit_and_sort_levels_were_upserted(15, 12);
  });

  it('should_skip_existing_versions_idempotently_when_seeding_catalog_twice', async () => {
    // Given
    const api = new SeedLevelsApiTest();
    await api.given_canonical_level_catalog();
    await api.when_seeding_level_catalog();

    // When
    await api.when_seeding_level_catalog();

    // Then
    api.then_reseed_skipped_all_existing_versions(27);
  });
});
