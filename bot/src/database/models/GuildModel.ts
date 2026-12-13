import mongoose, { Schema } from 'mongoose';
import type { GuildDocument } from '../../types/domain.js';

const GuildSchema = new Schema<GuildDocument>(
  {
    guildId: { type: String, required: true, unique: true },
    ownerId: { type: String, required: true },
    name: { type: String, required: true },
    prefix: { type: String, default: '!' },
    commandMode: { type: String, default: 'both' },
    defaultLocale: { type: String, default: 'en' },
    autoLocale: { type: Boolean, default: true },
    defaultDeliveryMode: { type: String, default: 'thread' },
    defaultCategoryId: String,
    defaultLogChannelId: String,
    planSlug: { type: String, default: 'free' },
    limitOverrides: { type: Schema.Types.Mixed },
    lastSavedAt: Date,
    staffRoleIds: { type: [String], default: [] },
    staffUserIds: { type: [String], default: [] },
    autoAddRoleIds: { type: [String], default: [] },
    autoAddUserIds: { type: [String], default: [] },
    excludeAutoAddUserIds: { type: [String], default: [] },
    ticketMessages: { type: Schema.Types.Mixed },
    ticketControls: { type: Schema.Types.Mixed },
  },
  { collection: 'guilds', timestamps: true }
);

export const GuildModel = mongoose.model<GuildDocument>('Guild', GuildSchema);
