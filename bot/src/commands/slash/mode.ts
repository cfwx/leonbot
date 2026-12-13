import { ApplicationCommandOptionType, type GuildMember, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { createCommand } from '../../base/slashcommand.js';
import type { CommandMode } from '../../types/domain.js';

export default createCommand({
  name: 'mode',
  description: 'Choose slash, prefix, or both command modes',
  defaultMemberPermissions: PermissionFlagsBits.ManageGuild,
  options: [
    {
      name: 'type',
      description: 'Command mode',
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: 'Both (default)', value: 'both' },
        { name: 'Slash only', value: 'slash' },
        { name: 'Prefix only', value: 'prefix' },
      ],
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

    const raw = interaction.options.getString('type', true);
    const mode: CommandMode = raw === 'slash' || raw === 'prefix' ? raw : 'both';
    await client.guildService.update(guildDoc.guildId, { commandMode: mode });
    await client.eventLogger.log(
      guildDoc.guildId,
      'mode_changed',
      interaction.user.id,
      interaction.user.username,
      `Command mode set to ${mode}`
    );

    await interaction.reply({
      content: client.localeService.t(locale, 'mode.updated', { mode }),
      flags: MessageFlags.Ephemeral,
    });
  },
});
