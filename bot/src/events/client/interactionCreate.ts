import { Events, type GuildMember, MessageFlags } from 'discord.js';
import { createEvent } from '../../base/event.js';

export default createEvent({
  name: Events.InteractionCreate,
  async run(client, interaction) {
    if (interaction.isAutocomplete()) {
      const cmd = client.slashCommands.get(interaction.commandName);
      if (cmd?.autocomplete) {
        await Promise.resolve(cmd.autocomplete(interaction)).catch(() => null);
      }
      return;
    }

    if (interaction.isButton()) {
      const parts = interaction.customId.split(':');
      if (parts[0] === 'leon_ticket') {
        if (parts[1] === 'open' && parts[2]) {
          await client.ticketService.openTicket(interaction, parts[2], parts[3] || 'general');
          return;
        }
        if (parts[1] === 'claim' && parts[2]) {
          await client.ticketService.claimTicket(interaction, parts[2]);
          return;
        }
        if (parts[1] === 'reopen' && parts[2]) {
          await client.ticketService.reopenTicket(interaction, parts[2]);
          return;
        }
        if (parts[1] === 'close_confirm' && parts[2] && interaction.guild && interaction.member) {
          await client.ticketService.handleCloseConfirm(interaction, parts[2]);
          return;
        }
        if (parts[1] === 'rate' && parts[2] && parts[3]) {
          await client.ticketService.handleRatingClick(interaction, parts[2], Number(parts[3]));
          return;
        }
        if (parts[1] === 'staff_panel' && parts[2]) {
          await client.ticketService.openStaffPanel(interaction, parts[2]);
          return;
        }
        if (parts[1] === 'staff_act' && parts[2] && parts[3]) {
          await client.ticketService.handleStaffAction(interaction, parts[2], parts[3]);
          return;
        }
        if (parts[1] === 'switch_cat' && parts[2]) {
          await client.ticketService.switchPanelToCategory(interaction, parts[2]);
          return;
        }
        if (parts[1] === 'delete' && interaction.guild && interaction.member) {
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
          const result = await client.ticketService.deleteTicketByChannel(
            interaction.guild,
            interaction.channelId,
            interaction.member as GuildMember,
            locale
          );
          await interaction.reply(result.payload);
          return;
        }
        if (parts[1] === 'close_instant' && interaction.guild && interaction.member) {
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
          const result = await client.ticketService.deleteTicketByChannel(
            interaction.guild,
            interaction.channelId,
            interaction.member as GuildMember,
            locale
          );
          await interaction.reply(result.payload);
          return;
        }
        if (parts[1] === 'close' && interaction.guild && interaction.member) {
          await client.ticketService.handleCloseRequest(interaction);
        }
      }
      return;
    }

    if (interaction.isStringSelectMenu()) {
      const parts = interaction.customId.split(':');
      if (parts[0] === 'leon_ticket' && parts[1] === 'select' && parts[2]) {
        await client.ticketService.openTicket(
          interaction,
          parts[2],
          interaction.values[0] || 'general'
        );
      } else if (parts[0] === 'leon_ticket' && parts[1] === 'staff_select' && parts[2]) {
        await client.ticketService.handleStaffAction(
          interaction,
          interaction.values[0] || 'html',
          parts[2]
        );
      } else if (parts[0] === 'leon_ticket' && parts[1] === 'msg_act' && parts[2]) {
        await client.ticketService.handleTicketMessageSelectAction(
          interaction,
          parts[2],
          interaction.values[0] || 'close'
        );
      }
      return;
    }

    if (interaction.isUserSelectMenu()) {
      const parts = interaction.customId.split(':');
      if (parts[0] === 'leon_ticket' && parts[2]) {
        if (parts[1] === 'staff_pick_add') {
          await client.ticketService.handleStaffUserPick(interaction, 'add', parts[2]);
        } else if (parts[1] === 'staff_pick_remove') {
          await client.ticketService.handleStaffUserPick(interaction, 'remove', parts[2]);
        }
      }
      return;
    }

    if (interaction.isModalSubmit()) {
      const parts = interaction.customId.split(':');
      if (parts[0] === 'leon_ticket') {
        if (parts[1] === 'modal' && parts[2] && parts[3]) {
          await client.ticketService.handleTicketModalSubmit(interaction, parts[2], parts[3]);
        } else if (parts[1] === 'rename_modal' && parts[2]) {
          await client.ticketService.handleRenameModalSubmit(interaction, parts[2]);
        } else if (parts[1] === 'close_reason' && parts[2]) {
          await client.ticketService.handleCloseReasonSubmit(interaction, parts[2]);
        }
      }
      return;
    }

    if (!interaction.isChatInputCommand()) {
      return;
    }

    if (!interaction.guild) {
      const locale = client.localeService.resolve(interaction.locale);
      await interaction.reply({
        content: client.localeService.t(locale, 'error.guild_only'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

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

    if (guildDoc.commandMode === 'prefix') {
      await interaction.reply({
        content: client.localeService.t(locale, 'error.prefix_only', {
          prefix: guildDoc.prefix,
          cmd: interaction.commandName,
        }),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const command = client.slashCommands.get(interaction.commandName);
    if (!command) {
      return;
    }

    await command.run(client, interaction);
  },
});
