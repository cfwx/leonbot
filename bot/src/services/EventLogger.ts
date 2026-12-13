import crypto from 'node:crypto';
import { AuditEventModel } from '../database/index.js';
import type { AuditEventType } from '../types/domain.js';

export class EventLogger {
  async log(
    guildId: string,
    type: AuditEventType,
    actorId: string,
    actorName: string,
    summary: string
  ): Promise<void> {
    await AuditEventModel.create({
      eventId: crypto.randomUUID().slice(0, 10),
      guildId,
      type,
      actorId,
      actorName,
      summary,
      createdAt: new Date(),
    }).catch(() => null);
  }
}
