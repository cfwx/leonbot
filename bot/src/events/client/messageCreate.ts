import { Events } from 'discord.js';
import { createEvent } from '../../base/event.js';

export default createEvent({
  name: Events.MessageCreate,
  async run(client, message) {
    if (message.author.bot || !message.guild) {
      return;
    }

    const guildDoc = await client.guildService.ensure(
      message.guild.id,
      message.guild.ownerId,
      message.guild.name
    );

    if (guildDoc.commandMode === 'slash') {
      return;
    }

    const prefix = guildDoc.prefix || process.env.DEFAULT_PREFIX || '!';
    if (!message.content.startsWith(prefix)) {
      return;
    }

    const body = message.content.slice(prefix.length).trim();
    if (!body) {
      return;
    }

    const parts = body.split(/\s+/);
    const cmdName = parts.shift()?.toLowerCase();
    if (!cmdName) {
      return;
    }

    const command = client.prefixCommands.get(cmdName);
    if (!command) {
      return;
    }

    await command.run(client, message, parts, cmdName);
  },
});
