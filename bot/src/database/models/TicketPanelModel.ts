import mongoose, { Schema } from 'mongoose';
import type { TicketPanelDocument } from '../../types/domain.js';

const TicketPanelSchema = new Schema<TicketPanelDocument>(
  {
    panelId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },
    ownerDiscordId: { type: String, required: true },
    name: { type: String, required: true },
    channelId: String,
    messageId: String,
    renderMode: { type: String, default: 'v2' },
    triggerKind: { type: String, default: 'buttons' },
    contentText: { type: String, default: '' },
    contentButtonPlacement: { type: String, default: 'below' },
    contentButtonLabel: { type: String, default: 'Open Ticket' },
    contentButtonEmoji: String,
    contentButtonStyle: { type: String, default: 'primary' },
    contentButtons: { type: Schema.Types.Mixed, default: [] },
    contentSelectPlaceholder: { type: String, default: '' },
    contentSelectOptions: { type: Schema.Types.Mixed, default: [] },
    embeds: { type: Schema.Types.Mixed, default: [] },
    v2Blocks: { type: Schema.Types.Mixed, default: [] },
    legacyActionRows: { type: Schema.Types.Mixed, default: [] },
    deliveryMode: { type: String, default: 'thread' },
    categoryId: String,
    parentChannelId: String,
    logChannelId: String,
    staffRoleIds: { type: [String], default: [] },
    staffUserIds: { type: [String], default: [] },
    autoAddRoleIds: { type: [String], default: [] },
    autoAddUserIds: { type: [String], default: [] },
    excludeAutoAddUserIds: { type: [String], default: [] },
    categories: { type: Schema.Types.Mixed, default: [] },
    useCustomControls: { type: Boolean, default: false },
    ticketControls: { type: Schema.Types.Mixed },
    useCustomMessages: { type: Boolean, default: false },
    ticketMessages: { type: Schema.Types.Mixed },
  },
  { collection: 'ticket_panels', timestamps: true }
);

export const TicketPanelModel = mongoose.model<TicketPanelDocument>(
  'TicketPanel',
  TicketPanelSchema
);
