import { Events } from 'discord.js';
import { createEvent } from '../../base/event.js';
import { TicketModel } from '../../database/index.js';

export default createEvent({
  name: Events.ChannelDelete,
  async run(_client, channel) {
    if (channel.isDMBased()) {
      return;
    }
    await TicketModel.updateMany(
      { channelId: channel.id, status: 'open' },
      { $set: { status: 'closed', closedAt: new Date() } }
    ).catch(() => null);
  },
});
