import mongoose, { Schema } from 'mongoose';
import type { TranscriptDocument } from '../../types/domain.js';

const TranscriptSchema = new Schema<TranscriptDocument>(
  {
    transcriptId: { type: String, required: true, unique: true },
    guildId: { type: String, required: true, index: true },
    guildName: { type: String, required: true },
    guildIconUrl: String,
    ticketId: { type: String, required: true },
    channelName: { type: String, required: true },
    categoryKey: { type: String, required: true },
    openerId: { type: String, required: true },
    openerName: { type: String, required: true },
    closedById: { type: String, required: true },
    closedByName: { type: String, required: true },
    participants: { type: Schema.Types.Mixed, default: [] },
    messages: { type: Schema.Types.Mixed, default: [] },
    retentionHours: { type: Number, default: 24 },
    expiresAt: { type: Date, default: null },
  },
  { collection: 'transcripts', timestamps: true }
);

export const TranscriptModel = mongoose.model<TranscriptDocument>('Transcript', TranscriptSchema);
