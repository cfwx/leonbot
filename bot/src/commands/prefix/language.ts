import { PermissionFlagsBits } from 'discord.js';
import { createPrefixCommand } from '../../base/prefixcommand.js';
import { UserModel } from '../../database/index.js';

export default createPrefixCommand({
  name: 'language',
  aliases: ['lang', 'idioma'],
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

    const nextLocale = client.localeService.resolve(args[0]);
    const autoLocale = args[1] ? args[1].toLowerCase() !== 'false' : guildDoc.autoLocale;

    await client.guildService.update(guildDoc.guildId, {
      defaultLocale: nextLocale,
      autoLocale,
    });
    await client.eventLogger.log(
      guildDoc.guildId,
      'language_changed',
      message.author.id,
      message.author.username,
      `Language updated to ${nextLocale} (auto: ${autoLocale})`
    );
    await message.reply(
      client.localeService.t(nextLocale, 'language.updated', {
        locale: nextLocale,
        auto: String(autoLocale),
      })
    );
  },
});
