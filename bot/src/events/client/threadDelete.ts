import { Events } from 'discord.js';
import { createEvent } from '../../base/event.js';
import { TicketModel } from '../../database/index.js';

export default createEvent({
  name: Events.ThreadDelete,
  async run(_client, thread) {
    await TicketModel.updateMany(
      { channelId: thread.id, status: 'open' },
      { $set: { status: 'closed', closedAt: new Date() } }
    ).catch(() => null);
  },
});
