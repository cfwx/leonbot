import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';
import { createPrefixCommand } from '../../base/prefixcommand.js';
import { UserModel } from '../../database/index.js';

export default createPrefixCommand({
  name: 'help',
  aliases: ['h', 'ajuda', 'ayuda'],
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

    await message.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [card],
    });
  },
});
