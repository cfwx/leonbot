import { PermissionFlagsBits } from 'discord.js';
import { createPrefixCommand } from '../../base/prefixcommand.js';
import { UserModel } from '../../database/index.js';

export default createPrefixCommand({
  name: 'prefix',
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

    if (!(await client.planGuard.canCustomizePrefix(guildDoc.guildId))) {
      await message.reply(client.localeService.t(locale, 'prefix.plan_required'));
      return;
    }

    const prefix = (args[0] || '').trim();
    if (prefix.length < 1 || prefix.length > 5) {
      await message.reply(client.localeService.t(locale, 'prefix.invalid'));
      return;
    }

    await client.guildService.update(guildDoc.guildId, { prefix });
    await client.eventLogger.log(
      guildDoc.guildId,
      'prefix_changed',
      message.author.id,
      message.author.username,
      `Prefix updated to ${prefix}`
    );
    await message.reply(client.localeService.t(locale, 'prefix.updated', { prefix }));
  },
});
