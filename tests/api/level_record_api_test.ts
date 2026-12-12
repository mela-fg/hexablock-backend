import { expect } from 'vitest';

import { LevelRecord } from '../../src/domain/level_record.js';
import { LevelMother } from '../mothers/level_mother.js';

export class LevelRecordApiTest {
  private input!: ReturnType<typeof LevelMother.input>;
  private outcome!: { record: LevelRecord } | { error: unknown };

  given_nested_json(): void {
    this.input = LevelMother.input();
  }

  given_invalid_level(condition: string): void {
    this.input = LevelMother.invalid(condition);
  }

  when_constructing_level(): void {
    try {
      this.outcome = { record: new LevelRecord(this.input) };
    } catch (error) {
      this.outcome = { error };
    }
  }

  then_should_preserve_json(): void {
    expect(this.outcome).toMatchObject({ record: this.input });
  }

  then_should_reject_level(message: string): void {
    expect(this.outcome).toHaveProperty('error.message', expect.stringContaining(message));
  }
}
