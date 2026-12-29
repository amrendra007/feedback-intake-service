import { Injectable } from '@nestjs/common';
import type { FeedbackRecord } from '@feedback/contracts';

@Injectable()
export class FeedbackRepository {
  private readonly records = new Map<string, FeedbackRecord>();

  save(record: FeedbackRecord): void {
    this.records.set(record.id, record);
  }

  findAll(): FeedbackRecord[] {
    return Array.from(this.records.values());
  }

  findById(id: string): FeedbackRecord | undefined {
    return this.records.get(id);
  }
}
