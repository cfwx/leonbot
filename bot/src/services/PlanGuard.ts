import { ChannelType, type Guild, PermissionFlagsBits } from 'discord.js';
import { GuildModel, PlanModel, TicketModel } from '../database/index.js';
import type { PlanLimits } from '../types/domain.js';

export class PlanGuard {
  private readonly fallbackLimits: PlanLimits = {
    maxPanels: 1,
    maxContainersPerMessage: 1,
    maxEmbedsPerMessage: 1,
    maxSelectOptions: 3,
    maxButtonsPerPanel: 2,
    maxOpenTicketsPerUser: 1,
    saveCooldownSeconds: 60,
    transcriptRetentionHours: 0,
    allowComponentsV2: true,
    allowCategoryMode: true,
    allowTranscripts: false,
    allowCustomPrefix: false,
    allowCustomMessages: false,
  };

  async getGuildLimits(guildId: string): Promise<PlanLimits> {
    const guild = await GuildModel.findOne({ guildId }).lean();
    const expired =
      guild?.planExpiresAt && new Date(guild.planExpiresAt).getTime() <= Date.now();
    const slug = expired ? 'free' : guild?.planSlug || 'free';
    const plan = await PlanModel.findOne({ slug }).lean();
    const base = plan?.limits || this.fallbackLimits;
    return {
      ...this.fallbackLimits,
      ...base,
      ...(guild?.limitOverrides || {}),
    };
  }

  async canCustomizePrefix(guildId: string): Promise<boolean> {
    const limits = await this.getGuildLimits(guildId);
    return Boolean(limits.allowCustomPrefix);
  }

  async checkOpenTicketQuota(
    guild: Guild,
    openerId: string
  ): Promise<{ allowed: boolean; max: number; current: number }> {
    const limits = await this.getGuildLimits(guild.id);
    const openTickets = await TicketModel.find({
      guildId: guild.id,
      openerId,
      status: 'open',
    }).lean();

    let activeCount = 0;
    const staleIds: string[] = [];

    for (const ticket of openTickets) {
      const channel =
        guild.channels.cache.get(ticket.channelId) ??
        (await guild.channels.fetch(ticket.channelId).catch(() => null));

      if (!channel) {
        staleIds.push(ticket.ticketId);
        continue;
      }

      if (channel.isThread()) {
        if (channel.archived) {
          staleIds.push(ticket.ticketId);
          continue;
        }
        const member = await channel.members.fetch(openerId).catch(() => null);
        if (!member) {
          staleIds.push(ticket.ticketId);
          continue;
        }
        activeCount += 1;
        continue;
      }

      if (channel.type === ChannelType.GuildText) {
        const canView = channel
          .permissionsFor(openerId)
          ?.has(PermissionFlagsBits.ViewChannel);
        if (canView === false) {
          staleIds.push(ticket.ticketId);
          continue;
        }
      }

      activeCount += 1;
    }

    if (staleIds.length > 0) {
      await TicketModel.updateMany(
        { ticketId: { $in: staleIds } },
        { $set: { status: 'closed', closedAt: new Date() } }
      ).catch(() => null);
    }

    return {
      allowed: activeCount < limits.maxOpenTicketsPerUser,
      max: limits.maxOpenTicketsPerUser,
      current: activeCount,
    };
  }
}
