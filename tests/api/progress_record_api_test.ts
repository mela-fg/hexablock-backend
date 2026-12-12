import { expect } from 'vitest';

import { ProgressRecord, type ProgressRecordData } from '../../src/domain/progress_record.js';
import { ProgressMother } from '../mothers/progress_mother.js';

export class ProgressRecordApiTest {
  private data!: ProgressRecordData;
  private outcome!: { record: ProgressRecord } | { error: unknown };

  given_progress(overrides: Partial<ProgressRecordData>): void {
    this.data = ProgressMother.data(overrides);
  }

  when_constructing(): void {
    try {
      this.outcome = { record: new ProgressRecord(this.data) };
    } catch (error) {
      this.outcome = { error };
    }
  }

  then_should_reject_progress(message: string): void {
    expect(this.outcome).toHaveProperty('error', expect.any(Error));
    expect(this.outcome).toMatchObject({ error: { message } });
  }

  then_should_accept_progress(): void {
    expect(this.outcome).toMatchObject({ record: this.data });
  }
}
