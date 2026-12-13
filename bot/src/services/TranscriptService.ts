import crypto from 'node:crypto';
import type { Guild, GuildMember, TextChannel, ThreadChannel } from 'discord.js';
import { TicketModel, TranscriptModel } from '../database/index.js';
import type {
  TicketDocument,
  TranscriptDocument,
  TranscriptMessage,
  TranscriptParticipant,
} from '../types/domain.js';
import { TranscriptHtmlBuilder } from './TranscriptHtmlBuilder.js';

export interface CapturedTranscript {
  transcriptId: string;
  url: string;
  expiresAt: Date | null;
  html: string;
  fileName: string;
}

export class TranscriptService {
  private readonly appUrl: string;
  private readonly htmlBuilder = new TranscriptHtmlBuilder();

  constructor() {
    this.appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  }

  private async collectDocument(
    channel: TextChannel | ThreadChannel,
    guild: Guild,
    ticket: TicketDocument,
    actor: GuildMember,
    openerName: string,
    transcriptId: string,
    retentionHours: number,
    expiresAt: Date | null
  ): Promise<TranscriptDocument> {
    const fetched = await channel.messages.fetch({ limit: 100 }).catch(() => null);
    const ordered = fetched
      ? Array.from(fetched.values()).sort((a, b) => a.createdTimestamp - b.createdTimestamp)
      : [];

    const participantMap = new Map<string, TranscriptParticipant>();

    const messages: TranscriptMessage[] = ordered.map((msg) => {
      const displayName =
        msg.member?.displayName || msg.author.globalName || msg.author.username;
      const avatarUrl = msg.author.displayAvatarURL({ size: 64 });
      const existing = participantMap.get(msg.author.id);
      if (existing) {
        existing.messageCount += 1;
      } else {
        participantMap.set(msg.author.id, {
          id: msg.author.id,
          username: msg.author.username,
          displayName,
          avatarUrl,
          isBot: msg.author.bot,
          messageCount: 1,
        });
      }

      return {
        id: msg.id,
        authorId: msg.author.id,
        authorName: displayName,
        authorAvatar: avatarUrl,
        isBot: msg.author.bot,
        content: msg.content || '',
        attachments: Array.from(msg.attachments.values()).map((a) => ({
          name: a.name || 'file',
          url: a.url,
          contentType: a.contentType || undefined,
        })),
        createdAt: msg.createdAt,
      };
    });

    const participants = Array.from(participantMap.values()).sort(
      (a, b) => b.messageCount - a.messageCount
    );

    return {
      transcriptId,
      guildId: guild.id,
      guildName: guild.name,
      guildIconUrl: guild.iconURL({ size: 128 }) || undefined,
      ticketId: ticket.ticketId,
      channelName: channel.name,
      categoryKey: ticket.categoryKey,
      openerId: ticket.openerId,
      openerName,
      closedById: actor.id,
      closedByName: actor.displayName || actor.user.username,
      participants,
      messages,
      retentionHours,
      createdAt: new Date(),
      expiresAt,
    };
  }

  async buildLocalHtmlOnly(
    channel: TextChannel | ThreadChannel,
    guild: Guild,
    ticket: TicketDocument,
    actor: GuildMember,
    openerName: string
  ): Promise<{ html: string; fileName: string }> {
    const doc = await this.collectDocument(
      channel,
      guild,
      ticket,
      actor,
      openerName,
      'local-export',
      0,
      null
    );
    return {
      html: this.htmlBuilder.build(doc),
      fileName: `transcript-${ticket.ticketId}.html`,
    };
  }

  async capture(
    channel: TextChannel | ThreadChannel,
    guild: Guild,
    ticket: TicketDocument,
    actor: GuildMember,
    openerName: string,
    retentionHours: number
  ): Promise<CapturedTranscript> {
    const transcriptId = crypto.randomBytes(6).toString('hex');
    const expiresAt =
      retentionHours > 0 ? new Date(Date.now() + retentionHours * 3600 * 1000) : null;

    const doc = await this.collectDocument(
      channel,
      guild,
      ticket,
      actor,
      openerName,
      transcriptId,
      retentionHours,
      expiresAt
    );

    await TranscriptModel.create(doc);

    await TicketModel.updateOne(
      { ticketId: ticket.ticketId },
      { $set: { transcriptId } }
    ).catch(() => null);

    return {
      transcriptId,
      url: `${this.appUrl}/transcript/${transcriptId}`,
      expiresAt,
      html: this.htmlBuilder.build(doc),
      fileName: `transcript-${ticket.ticketId}.html`,
    };
  }
}
