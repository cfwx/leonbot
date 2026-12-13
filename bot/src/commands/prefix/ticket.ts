import { ChannelType, PermissionFlagsBits, type ThreadChannel } from 'discord.js';
import crypto from 'node:crypto';
import { createPrefixCommand } from '../../base/prefixcommand.js';
import { TicketModel, TicketPanelModel, UserModel } from '../../database/index.js';

export default createPrefixCommand({
  name: 'ticket',
  aliases: ['tk'],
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

    const sub = (args[0] || '').toLowerCase();

    if (sub === 'panel') {
      if (
        !message.member.permissions.has(PermissionFlagsBits.ManageGuild) &&
        !message.member.permissions.has(PermissionFlagsBits.Administrator)
      ) {
        await message.reply(client.localeService.t(locale, 'error.no_permission'));
        return;
      }

      const targetChannel = message.channel;
      if (targetChannel.type !== ChannelType.GuildText) {
        await message.reply(client.localeService.t(locale, 'error.ticket_create_failed'));
        return;
      }

      let panel = await TicketPanelModel.findOne({ guildId: guildDoc.guildId }).lean();
      if (!panel) {
        const created = await TicketPanelModel.create({
          panelId: crypto.randomUUID().slice(0, 8),
          guildId: guildDoc.guildId,
          ownerDiscordId: message.guild.ownerId,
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
        message.author.id,
        message.author.username,
        `Deployed panel ${panel.name} to #${targetChannel.name}`
      );
      await message.reply(
        client.localeService.t(locale, 'ticket.panel_deployed', { channel: `<#${targetChannel.id}>` })
      );
      return;
    }

    if (sub === 'close') {
      const result = await client.ticketService.closeTicketByChannel(
        message.guild,
        message.channelId,
        message.member,
        locale
      );
      const replyPayload = {
        content: result.payload.content,
        embeds: result.payload.embeds,
        components: result.payload.components,
        files: result.payload.files,
        flags: result.ok ? result.payload.flags : undefined,
      };
      await message.reply(replyPayload);
      return;
    }

    if (sub === 'claim') {
      const ticket = await TicketModel.findOne({
        guildId: guildDoc.guildId,
        channelId: message.channelId,
        status: 'open',
      }).lean();
      if (!ticket) {
        await message.reply(client.localeService.t(locale, 'error.ticket_not_found'));
        return;
      }
      const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
      if (!client.ticketService.isStaff(message.member, panel, guildDoc)) {
        await message.reply(client.localeService.t(locale, 'error.no_permission'));
        return;
      }
      await TicketModel.updateOne({ ticketId: ticket.ticketId }, { $set: { claimedById: message.member.id } });
      await client.eventLogger.log(
        guildDoc.guildId,
        'ticket_claimed',
        message.author.id,
        message.author.username,
        `Claimed ticket ${ticket.ticketId}`
      );
      await message.reply(client.localeService.t(locale, 'ticket.claimed', { user: `<@${message.member.id}>` }));
      return;
    }

    if (sub === 'add' || sub === 'remove') {
      const target = message.mentions.users.first();
      if (!target) {
        await message.reply(client.localeService.t(locale, 'error.ticket_not_found'));
        return;
      }
      const channel = message.channel;
      if (channel.isThread()) {
        if (sub === 'add') {
          await (channel as ThreadChannel).members.add(target.id).catch(() => null);
        } else {
          await (channel as ThreadChannel).members.remove(target.id).catch(() => null);
        }
      } else if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites.edit(target.id, {
          ViewChannel: sub === 'add',
          SendMessages: sub === 'add',
          ReadMessageHistory: sub === 'add',
        });
      }
      if (sub === 'remove') {
        await TicketModel.updateMany(
          { guildId: guildDoc.guildId, channelId: channel.id, openerId: target.id, status: 'open' },
          { $set: { status: 'closed', closedAt: new Date() } }
        ).catch(() => null);
      }
      await client.eventLogger.log(
        guildDoc.guildId,
        sub === 'add' ? 'ticket_member_added' : 'ticket_member_removed',
        message.author.id,
        message.author.username,
        `${sub === 'add' ? 'Added' : 'Removed'} ${target.username}`
      );
      await message.reply(
        client.localeService.t(locale, sub === 'add' ? 'ticket.user_added' : 'ticket.user_removed', {
          user: `<@${target.id}>`,
        })
      );
    }
  },
});
