import { ApplicationCommandOptionType, type GuildMember, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { createCommand } from '../../base/slashcommand.js';

export default createCommand({
  name: 'language',
  description: 'Configure bot language and region auto-detection',
  defaultMemberPermissions: PermissionFlagsBits.ManageGuild,
  options: [
    {
      name: 'locale',
      description: 'Fallback language',
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: 'English', value: 'en' },
        { name: 'Português', value: 'pt' },
        { name: 'Español', value: 'es' },
      ],
    },
    {
      name: 'auto',
      description: 'Auto-detect user Discord locale',
      type: ApplicationCommandOptionType.Boolean,
      required: false,
    },
  ],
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

    const member = interaction.member as GuildMember | null;
    if (!member?.permissions.has(PermissionFlagsBits.ManageGuild) && !member?.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: client.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const nextLocale = client.localeService.resolve(interaction.options.getString('locale', true));
    const autoOpt = interaction.options.getBoolean('auto');
    const autoLocale = autoOpt === null ? guildDoc.autoLocale : autoOpt;

    await client.guildService.update(guildDoc.guildId, {
      defaultLocale: nextLocale,
      autoLocale,
    });
    await client.eventLogger.log(
      guildDoc.guildId,
      'language_changed',
      interaction.user.id,
      interaction.user.username,
      `Language updated to ${nextLocale} (auto: ${autoLocale})`
    );

    await interaction.reply({
      content: client.localeService.t(nextLocale, 'language.updated', {
        locale: nextLocale,
        auto: String(autoLocale),
      }),
      flags: MessageFlags.Ephemeral,
    });
  },
});
