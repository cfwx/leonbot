import { MessageFlags } from 'discord.js';
import { createCommand } from '../../base/slashcommand.js';

export default createCommand({
  name: 'ping',
  description: 'Check Leon gateway and API latency',
  async run(client, interaction) {
    if (!interaction.guild) return;
    const guildDoc = await client.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = client.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const start = Date.now();
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const api = Date.now() - start;
    await interaction.editReply({
      content: client.localeService.t(locale, 'ping.reply', {
        ws: Math.max(0, client.ws.ping),
        api,
      }),
    });
  },
});
