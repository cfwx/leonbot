import { ApplicationCommandOptionType, type GuildMember, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { createCommand } from '../../base/slashcommand.js';

export default createCommand({
  name: 'prefix',
  description: 'Change the server command prefix',
  defaultMemberPermissions: PermissionFlagsBits.ManageGuild,
  options: [
    {
      name: 'value',
      description: 'New prefix (1-5 chars)',
      type: ApplicationCommandOptionType.String,
      required: true,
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

    if (!(await client.planGuard.canCustomizePrefix(guildDoc.guildId))) {
      await interaction.reply({
        content: client.localeService.t(locale, 'prefix.plan_required'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const prefix = interaction.options.getString('value', true).trim();
    if (prefix.length < 1 || prefix.length > 5) {
      await interaction.reply({
        content: client.localeService.t(locale, 'prefix.invalid'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await client.guildService.update(guildDoc.guildId, { prefix });
    await client.eventLogger.log(
      guildDoc.guildId,
      'prefix_changed',
      interaction.user.id,
      interaction.user.username,
      `Prefix updated to ${prefix}`
    );

    await interaction.reply({
      content: client.localeService.t(locale, 'prefix.updated', { prefix }),
      flags: MessageFlags.Ephemeral,
    });
  },
});
