import { PermissionFlagsBits } from 'discord.js';
import { createPrefixCommand } from '../../base/prefixcommand.js';
import { UserModel } from '../../database/index.js';
import type { CommandMode } from '../../types/domain.js';

export default createPrefixCommand({
  name: 'mode',
  async run(client, message, args) {
    if (!message.guild || !message.member) return;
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

    if (
      !message.member.permissions.has(PermissionFlagsBits.ManageGuild) &&
      !message.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      await message.reply(client.localeService.t(locale, 'error.no_permission'));
      return;
    }

    const raw = args[0]?.toLowerCase();
    const mode: CommandMode = raw === 'slash' || raw === 'prefix' ? raw : 'both';
    await client.guildService.update(guildDoc.guildId, { commandMode: mode });
    await client.eventLogger.log(
      guildDoc.guildId,
      'mode_changed',
      message.author.id,
      message.author.username,
      `Command mode set to ${mode}`
    );
    await message.reply(client.localeService.t(locale, 'mode.updated', { mode }));
  },
});
