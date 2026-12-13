import { Events } from 'discord.js';
import { createEvent } from '../../base/event.js';
import { TicketModel } from '../../database/index.js';

export default createEvent({
  name: Events.ThreadMembersUpdate,
  async run(_client, _addedMembers, removedMembers, thread) {
    const removedIds = Array.from(removedMembers.keys());
    if (removedIds.length === 0) {
      return;
    }
    await TicketModel.updateMany(
      {
        channelId: thread.id,
        openerId: { $in: removedIds },
        status: 'open',
      },
      { $set: { status: 'closed', closedAt: new Date() } }
    ).catch(() => null);
  },
});
