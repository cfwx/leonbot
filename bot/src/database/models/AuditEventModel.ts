import mongoose, { Schema } from 'mongoose';
import type { AuditEventDocument } from '../../types/domain.js';

const AuditEventSchema = new Schema<AuditEventDocument>(
  {
    eventId: { type: String, required: true },
    guildId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    summary: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'audit_logs' }
);

export const AuditEventModel = mongoose.model<AuditEventDocument>('AuditEvent', AuditEventSchema);
