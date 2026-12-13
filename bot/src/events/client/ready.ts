import { Events } from 'discord.js';
import { createEvent } from '../../base/event.js';
import { EmojiSync } from '../../handlers/emojis.js';

export default createEvent({
  name: Events.ClientReady,
  once: true,
  async run(client) {
    console.log(`[BOT] Online as ${client.user?.tag}`);
    const emojis = new EmojiSync();
    await emojis.load(client).catch(() => null);
    await emojis.fetchAll(client).catch(() => null);
  },
});
