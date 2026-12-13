import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';
import { createCommand } from '../../base/slashcommand.js';

export default createCommand({
  name: 'help',
  description: 'Show Leon ticket commands and server settings',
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
    const card = new ContainerBuilder()
      .setAccentColor(0x5865f2)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## ${client.localeService.t(locale, 'help.title')}\n${client.localeService.t(locale, 'help.description', {
            prefix: guildDoc.prefix,
            mode: guildDoc.commandMode,
            locale,
          })}`
        )
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(client.localeService.t(locale, 'help.commands_list'))
      );

    await interaction.reply({
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      components: [card],
    });
  },
});
