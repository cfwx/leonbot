import {
  ApplicationCommandOptionType,
  ChannelType,
  type GuildMember,
  MessageFlags,
  PermissionFlagsBits,
  type TextChannel,
  type ThreadChannel,
} from 'discord.js';
import crypto from 'node:crypto';
import { createCommand } from '../../base/slashcommand.js';
import { TicketModel, TicketPanelModel } from '../../database/index.js';

export default createCommand({
  name: 'ticket',
  description: 'Manage ticket panels and active tickets',
  options: [
    {
      name: 'panel',
      description: 'Deploy or create a quick ticket panel in this channel',
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: 'channel',
          description: 'Target channel',
          type: ApplicationCommandOptionType.Channel,
          channelTypes: [ChannelType.GuildText],
          required: false,
        },
        {
          name: 'panel_id',
          description: 'Existing panel ID',
          type: ApplicationCommandOptionType.String,
          required: false,
        },
      ],
    },
    {
      name: 'close',
      description: 'Close the current ticket',
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: 'claim',
      description: 'Claim the current ticket',
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: 'add',
      description: 'Add a user to the current ticket',
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: 'user',
          description: 'User to add',
          type: ApplicationCommandOptionType.User,
          required: true,
        },
      ],
    },
    {
      name: 'remove',
      description: 'Remove a user from the current ticket',
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: 'user',
          description: 'User to remove',
          type: ApplicationCommandOptionType.User,
          required: true,
        },
      ],
    },
    {
      name: 'staff',
      description: 'View configured staff and auto-add exclusions',
      type: ApplicationCommandOptionType.Subcommand,
    },
  ],
  async run(client, interaction) {
    if (!interaction.guild || !interaction.member) return;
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
    const member = interaction.member as GuildMember;
    const sub = interaction.options.getSubcommand();

    if (sub === 'panel') {
      if (!member.permissions.has(PermissionFlagsBits.ManageGuild) && !member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({
          content: client.localeService.t(locale, 'error.no_permission'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const targetChannel = (interaction.options.getChannel('channel') || interaction.channel) as TextChannel | null;
      if (!targetChannel || targetChannel.type !== ChannelType.GuildText) {
        await interaction.reply({
          content: client.localeService.t(locale, 'error.ticket_create_failed'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const panelId = interaction.options.getString('panel_id');
      let panel = panelId
        ? await TicketPanelModel.findOne({ guildId: guildDoc.guildId, panelId }).lean()
        : await TicketPanelModel.findOne({ guildId: guildDoc.guildId }).lean();

      if (!panel) {
        const created = await TicketPanelModel.create({
          panelId: crypto.randomUUID().slice(0, 8),
          guildId: guildDoc.guildId,
          ownerDiscordId: interaction.guild.ownerId,
          name: 'Primary Support Panel',
          channelId: targetChannel.id,
          renderMode: 'v2',
          triggerKind: 'buttons',
          contentText: 'Need assistance? Open a ticket below.',
          contentButtonPlacement: 'below',
          contentButtonLabel: 'Open Ticket',
          contentButtonStyle: 'primary',
          contentButtons: [{ id: 'btn_1', categoryKey: 'support', label: 'Open Ticket', style: 'primary' }],
          contentSelectPlaceholder: 'Select support topic',
          contentSelectOptions: [{ id: 'opt_1', categoryKey: 'support', label: 'General Support', description: 'Questions & help' }],
          embeds: [{ id: 'emb_1', title: 'Support Tickets', description: 'Select an option below.', color: '#5865f2' }],
          v2Blocks: [
            {
              id: 'ctr_1',
              kind: 'container',
              accentColor: '#5865f2',
              spoiler: false,
              children: [
                { id: 'txt_1', kind: 'text', content: '# Leon Support\nOpen a private ticket with our team.' },
                { id: 'sep_1', kind: 'separator', divider: true, spacing: 'small' },
                {
                  id: 'row_1',
                  kind: 'action_row',
                  triggerKind: 'buttons',
                  buttons: [{ id: 'btn_1', categoryKey: 'support', label: 'Open Ticket', style: 'primary' }],
                  selectOptions: [],
                },
              ],
            },
          ],
          deliveryMode: 'thread',
          categories: [
            {
              key: 'support',
              label: 'General Support',
              description: 'Help & account support',
              welcomeTitle: 'Support Ticket',
              welcomeMessage: 'Describe your issue clearly and our team will respond soon.',
            },
          ],
        });
        panel = created.toObject();
      }

      await client.ticketService.deployPanel(panel, targetChannel);
      await client.eventLogger.log(
        guildDoc.guildId,
        'panel_deployed',
        interaction.user.id,
        interaction.user.username,
        `Deployed panel ${panel.name} to #${targetChannel.name}`
      );
      await interaction.reply({
        content: client.localeService.t(locale, 'ticket.panel_deployed', { channel: `<#${targetChannel.id}>` }),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (sub === 'close') {
      const result = await client.ticketService.closeTicketByChannel(
        interaction.guild,
        interaction.channelId,
        member,
        locale
      );
      await interaction.reply(result.payload);
      return;
    }

    if (sub === 'claim') {
      const ticket = await TicketModel.findOne({
        guildId: guildDoc.guildId,
        channelId: interaction.channelId,
        status: 'open',
      }).lean();
      if (!ticket) {
        await interaction.reply({
          content: client.localeService.t(locale, 'error.ticket_not_found'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
      if (!client.ticketService.isStaff(member, panel, guildDoc)) {
        await interaction.reply({
          content: client.localeService.t(locale, 'error.no_permission'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      await TicketModel.updateOne({ ticketId: ticket.ticketId }, { $set: { claimedById: member.id } });
      await client.eventLogger.log(
        guildDoc.guildId,
        'ticket_claimed',
        member.id,
        member.user.username,
        `Claimed ticket ${ticket.ticketId}`
      );
      await interaction.reply({
        content: client.localeService.t(locale, 'ticket.claimed', { user: `<@${member.id}>` }),
      });
      return;
    }

    if (sub === 'add' || sub === 'remove') {
      const targetUser = interaction.options.getUser('user', true);
      const ticket = await TicketModel.findOne({
        guildId: guildDoc.guildId,
        channelId: interaction.channelId,
        status: 'open',
      }).lean();
      if (!ticket) {
        await interaction.reply({
          content: client.localeService.t(locale, 'error.ticket_not_found'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const channel = interaction.channel;
      if (channel?.isThread()) {
        if (sub === 'add') {
          await (channel as ThreadChannel).members.add(targetUser.id).catch(() => null);
        } else {
          await (channel as ThreadChannel).members.remove(targetUser.id).catch(() => null);
        }
      } else if (channel && channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites.edit(targetUser.id, {
          ViewChannel: sub === 'add',
          SendMessages: sub === 'add',
          ReadMessageHistory: sub === 'add',
        });
      }

      if (sub === 'remove' && targetUser.id === ticket.openerId) {
        await TicketModel.updateOne(
          { ticketId: ticket.ticketId },
          { $set: { status: 'closed', closedAt: new Date() } }
        ).catch(() => null);
      }

      await client.eventLogger.log(
        guildDoc.guildId,
        sub === 'add' ? 'ticket_member_added' : 'ticket_member_removed',
        interaction.user.id,
        interaction.user.username,
        `${sub === 'add' ? 'Added' : 'Removed'} ${targetUser.username} on ticket ${ticket.ticketId}`
      );

      await interaction.reply({
        content: client.localeService.t(locale, sub === 'add' ? 'ticket.user_added' : 'ticket.user_removed', {
          user: `<@${targetUser.id}>`,
        }),
      });
      return;
    }

    if (sub === 'staff') {
      const roles = guildDoc.staffRoleIds.length > 0 ? guildDoc.staffRoleIds.map((r) => `<@&${r}>`).join(', ') : 'none';
      const users = guildDoc.staffUserIds.length > 0 ? guildDoc.staffUserIds.map((u) => `<@${u}>`).join(', ') : 'none';
      const excluded = guildDoc.excludeAutoAddUserIds.length > 0
        ? guildDoc.excludeAutoAddUserIds.map((u) => `<@${u}>`).join(', ')
        : 'none';
      await interaction.reply({
        content: client.localeService.t(locale, 'ticket.staff_summary', { roles, users, excluded }),
        flags: MessageFlags.Ephemeral,
      });
    }
  },
});
