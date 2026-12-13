import mongoose, { Schema } from 'mongoose';
import type { TicketDocument } from '../../types/domain.js';

const TicketSchema = new Schema<TicketDocument>(
  {
    ticketId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },
    panelId: { type: String, required: true },
    channelId: { type: String, required: true },
    deliveryMode: { type: String, default: 'thread' },
    openerId: { type: String, required: true },
    categoryKey: { type: String, required: true },
    claimedById: String,
    status: { type: String, default: 'open' },
    rating: Number,
    closeReason: String,
    welcomeMessageId: String,
    transcriptId: String,
    closedAt: Date,
  },
  { collection: 'tickets', timestamps: true }
);

export const TicketModel = mongoose.model<TicketDocument>('Ticket', TicketSchema);
