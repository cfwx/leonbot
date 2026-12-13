import crypto from 'node:crypto';
import { Database } from '../db/Database';
import { AuditEventDocument, AuditEventType } from '../types/domain';

export class EventLogger {
  constructor(private readonly db: Database) {}

  async log(
    guildId: string,
    type: AuditEventType,
    actorId: string,
    actorName: string,
    summary: string
  ): Promise<void> {
    try {
      const col = await this.db.auditLogs();
      await col.insertOne({
        eventId: crypto.randomUUID().slice(0, 10),
        guildId,
        type,
        actorId,
        actorName,
        summary,
        createdAt: new Date(),
      });
    } catch {
      return;
    }
  }

  async getRecent(guildId: string, limit = 10): Promise<AuditEventDocument[]> {
    const col = await this.db.auditLogs();
    return col.find({ guildId }).sort({ createdAt: -1 }).limit(limit).toArray();
  }
}
