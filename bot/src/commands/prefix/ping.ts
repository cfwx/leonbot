import { createPrefixCommand } from '../../base/prefixcommand.js';
import { UserModel } from '../../database/index.js';

export default createPrefixCommand({
  name: 'ping',
  async run(client, message) {
    if (!message.guild) return;
    const guildDoc = await client.guildService.ensure(
      message.guild.id,
      message.guild.ownerId,
      message.guild.name
    );
    const userDoc = await UserModel.findOne({ discordId: message.author.id }).lean();
    const locale = client.localeService.fromGuildAndUser(
      userDoc?.locale,
      message.guild.preferredLocale,
      guildDoc
    );
    const start = Date.now();
    const sent = await message.reply('...');
    const api = Date.now() - start;
    await sent.edit(
      client.localeService.t(locale, 'ping.reply', {
        ws: Math.max(0, client.ws.ping),
        api,
      })
    );
  },
});
