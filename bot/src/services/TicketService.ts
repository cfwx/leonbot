import {
  ActionRowBuilder,
  ApplicationEmoji,
  AttachmentBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  ChannelType,
  Collection,
  ContainerBuilder,
  FileBuilder,
  type Guild,
  type GuildMember,
  MessageFlags,
  type ModalSubmitInteraction,
  type OverwriteResolvable,
  PermissionFlagsBits,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  type StringSelectMenuInteraction,
  StringSelectMenuOptionBuilder,
  type TextChannel,
  TextDisplayBuilder,
  ThreadAutoArchiveDuration,
  type ThreadChannel,
  UserSelectMenuBuilder,
  type UserSelectMenuInteraction,
} from 'discord.js';
import crypto from 'node:crypto';
import { TicketModel, TicketPanelModel } from '../database/index.js';
import type {
  ButtonStyleKind,
  DefaultEmojiPack,
  GuildDocument,
  ModalFieldConfig,
  PlanLimits,
  StaffActionKey,
  StaffPanelVisualConfig,
  SupportedLocale,
  TicketActionButtonConfig,
  TicketCategory,
  TicketControlsConfig,
  TicketMessagesConfig,
  TicketPanelDocument,
} from '../types/domain.js';
import { EmojiHelper } from './EmojiHelper.js';
import { EventLogger } from './EventLogger.js';
import { GuildService } from './GuildService.js';
import { LocaleService } from './LocaleService.js';
import { type BuiltDiscordMessage, MessageTemplateBuilder } from './MessageTemplateBuilder.js';
import { type ExtractedModalAnswers, ModalBuilderService } from './ModalBuilderService.js';
import { PanelPayloadBuilder } from './PanelPayloadBuilder.js';
import { PlanGuard } from './PlanGuard.js';
import { TemplateEngine } from './TemplateEngine.js';
import { TranscriptService } from './TranscriptService.js';

export class TicketService {
  private readonly payloadBuilder = new PanelPayloadBuilder();
  private readonly templateEngine = new TemplateEngine();
  private readonly transcriptService = new TranscriptService();
  private readonly emojiHelper = new EmojiHelper();
  private readonly modalService = new ModalBuilderService();
  private readonly messageBuilder: MessageTemplateBuilder;

  constructor(
    private readonly guildService: GuildService,
    private readonly planGuard: PlanGuard,
    private readonly localeService: LocaleService,
    private readonly eventLogger: EventLogger,
    private readonly appEmojis?: Collection<string, ApplicationEmoji>
  ) {
    this.messageBuilder = new MessageTemplateBuilder(this.localeService, this.templateEngine);
  }

  private botEmojiTag(name: string): string | undefined {
    const emoji = this.appEmojis?.get(name);
    if (!emoji || !emoji.id) return undefined;
    return emoji.animated ? `<a:${emoji.name}:${emoji.id}>` : `<:${emoji.name}:${emoji.id}>`;
  }

  private defaultEmoji(
    controls: TicketControlsConfig,
    slot: keyof DefaultEmojiPack,
    botIconName: string
  ): string | undefined {
    return controls.defaultEmojis?.[slot] || this.botEmojiTag(botIconName);
  }

  private mapButtonStyle(style?: ButtonStyleKind): ButtonStyle {
    switch (style) {
      case 'secondary':
        return ButtonStyle.Secondary;
      case 'success':
        return ButtonStyle.Success;
      case 'danger':
        return ButtonStyle.Danger;
      default:
        return ButtonStyle.Primary;
    }
  }

  private parseColorHex(hex?: string): number {
    if (!hex) return 0x2563eb;
    const parsed = Number.parseInt(hex.replace('#', '').trim(), 16);
    return Number.isNaN(parsed) ? 0x2563eb : parsed;
  }

  private resolveControls(
    guildDoc: GuildDocument,
    panel: TicketPanelDocument | null,
    locale: SupportedLocale,
    category?: TicketCategory
  ): TicketControlsConfig {
    const defaults: TicketControlsConfig = {
      claim: {
        enabled: true,
        label: this.localeService.t(locale, 'button.claim'),
        style: 'secondary',
      },
      close: {
        enabled: true,
        label: this.localeService.t(locale, 'button.close'),
        style: 'danger',
      },
      staffPanel: {
        enabled: false,
        label: this.localeService.t(locale, 'button.staff_panel'),
        style: 'primary',
      },
      reopen: {
        enabled: true,
        label: this.localeService.t(locale, 'button.reopen'),
        style: 'success',
      },
      deleteTicket: {
        enabled: true,
        label: this.localeService.t(locale, 'button.delete_ticket'),
        style: 'danger',
      },
      buttonOrder: ['claim', 'close', 'staffPanel'],
      closeBehavior: 'instant',
      renameOnClose: true,
      notifyOpenerOnClaim: false,
      notifyOpenerOnReopen: true,
      controlsDisplayMode: 'buttons',
      controlsSelectPlaceholder: 'Select a ticket action...',
      staffPanelMode: 'button',
      staffActions: {
        addMember: true,
        removeMember: true,
        notifyUser: true,
        renameTicket: true,
        unclaimTicket: true,
        downloadHtml: true,
      },
    };

    const gCtrl = guildDoc.ticketControls || {};
    const pCtrl = panel?.useCustomControls ? panel.ticketControls || {} : {};
    const cCtrl = category?.useCustomControls ? category.ticketControls || {} : {};

    return {
      claim: { ...defaults.claim, ...(gCtrl.claim || {}), ...(pCtrl.claim || {}), ...(cCtrl.claim || {}) },
      close: { ...defaults.close, ...(gCtrl.close || {}), ...(pCtrl.close || {}), ...(cCtrl.close || {}) },
      staffPanel: {
        ...defaults.staffPanel,
        ...(gCtrl.staffPanel || {}),
        ...(pCtrl.staffPanel || {}),
        ...(cCtrl.staffPanel || {}),
      },
      reopen: {
        ...defaults.reopen!,
        ...(gCtrl.reopen || {}),
        ...(pCtrl.reopen || {}),
        ...(cCtrl.reopen || {}),
      },
      deleteTicket: {
        ...defaults.deleteTicket!,
        ...(gCtrl.deleteTicket || {}),
        ...(pCtrl.deleteTicket || {}),
        ...(cCtrl.deleteTicket || {}),
      },
      buttonOrder:
        cCtrl.buttonOrder || pCtrl.buttonOrder || gCtrl.buttonOrder || defaults.buttonOrder,
      closeBehavior:
        cCtrl.closeBehavior || pCtrl.closeBehavior || gCtrl.closeBehavior || defaults.closeBehavior,
      renameOnClose:
        cCtrl.renameOnClose ??
        pCtrl.renameOnClose ??
        gCtrl.renameOnClose ??
        defaults.renameOnClose,
      notifyOpenerOnClaim:
        cCtrl.notifyOpenerOnClaim ??
        pCtrl.notifyOpenerOnClaim ??
        gCtrl.notifyOpenerOnClaim ??
        defaults.notifyOpenerOnClaim,
      notifyOpenerOnReopen:
        cCtrl.notifyOpenerOnReopen ??
        pCtrl.notifyOpenerOnReopen ??
        gCtrl.notifyOpenerOnReopen ??
        defaults.notifyOpenerOnReopen,
      controlsDisplayMode:
        cCtrl.controlsDisplayMode ||
        pCtrl.controlsDisplayMode ||
        gCtrl.controlsDisplayMode ||
        defaults.controlsDisplayMode,
      controlsSelectPlaceholder:
        cCtrl.controlsSelectPlaceholder ||
        pCtrl.controlsSelectPlaceholder ||
        gCtrl.controlsSelectPlaceholder ||
        defaults.controlsSelectPlaceholder,
      defaultEmojis: {
        ...(gCtrl.defaultEmojis || {}),
        ...(pCtrl.defaultEmojis || {}),
        ...(cCtrl.defaultEmojis || {}),
      },
      staffPanelConfig:
        cCtrl.staffPanelConfig || pCtrl.staffPanelConfig || gCtrl.staffPanelConfig,
      requireCloseConfirm:
        cCtrl.requireCloseConfirm ??
        pCtrl.requireCloseConfirm ??
        gCtrl.requireCloseConfirm ??
        false,
      requireCloseReason:
        cCtrl.requireCloseReason ??
        pCtrl.requireCloseReason ??
        gCtrl.requireCloseReason ??
        false,
      staffOnlyClose:
        cCtrl.staffOnlyClose ?? pCtrl.staffOnlyClose ?? gCtrl.staffOnlyClose ?? false,
      lockToClaimer:
        cCtrl.lockToClaimer ?? pCtrl.lockToClaimer ?? gCtrl.lockToClaimer ?? false,
      pingStaffOnOpen:
        cCtrl.pingStaffOnOpen ?? pCtrl.pingStaffOnOpen ?? gCtrl.pingStaffOnOpen ?? false,
      enableRating:
        cCtrl.enableRating ?? pCtrl.enableRating ?? gCtrl.enableRating ?? false,
      ticketNamePattern:
        cCtrl.ticketNamePattern || pCtrl.ticketNamePattern || gCtrl.ticketNamePattern,
      defaultModalEnabled:
        cCtrl.defaultModalEnabled ?? pCtrl.defaultModalEnabled ?? gCtrl.defaultModalEnabled,
      defaultModalTitle:
        cCtrl.defaultModalTitle || pCtrl.defaultModalTitle || gCtrl.defaultModalTitle,
      defaultModalFields:
        cCtrl.defaultModalFields || pCtrl.defaultModalFields || gCtrl.defaultModalFields,
      staffPanelMode:
        cCtrl.staffPanelMode ||
        pCtrl.staffPanelMode ||
        gCtrl.staffPanelMode ||
        defaults.staffPanelMode,
      staffActions: {
        ...defaults.staffActions,
        ...(gCtrl.staffActions || {}),
        ...(pCtrl.staffActions || {}),
        ...(cCtrl.staffActions || {}),
      },
    };
  }

  private resolveModalConfig(
    guildDoc: GuildDocument,
    panel: TicketPanelDocument | null,
    category?: TicketCategory
  ): { title: string; fields: ModalFieldConfig[] } | null {
    if (category?.modalMode === 'disabled') {
      return null;
    }
    if (
      category?.modalMode === 'custom' ||
      (!category?.modalMode && category?.modalEnabled)
    ) {
      if (Array.isArray(category.modalFields) && category.modalFields.length > 0) {
        return {
          title: category.modalTitle || category.label || 'Ticket Form',
          fields: category.modalFields,
        };
      }
      return null;
    }
    const pCtrl = panel?.useCustomControls ? panel.ticketControls : undefined;
    if (
      pCtrl?.defaultModalEnabled &&
      Array.isArray(pCtrl.defaultModalFields) &&
      pCtrl.defaultModalFields.length > 0
    ) {
      return {
        title: pCtrl.defaultModalTitle || panel?.name || 'Ticket Form',
        fields: pCtrl.defaultModalFields,
      };
    }
    const gCtrl = guildDoc.ticketControls;
    if (
      gCtrl?.defaultModalEnabled &&
      Array.isArray(gCtrl.defaultModalFields) &&
      gCtrl.defaultModalFields.length > 0
    ) {
      return {
        title: gCtrl.defaultModalTitle || guildDoc.name || 'Ticket Form',
        fields: gCtrl.defaultModalFields,
      };
    }
    return null;
  }

  private resolveStaffPanelVisual(
    controls: TicketControlsConfig,
    locale: SupportedLocale,
    ticketId: string
  ): StaffPanelVisualConfig {
    const raw = controls.staffPanelConfig || {};
    const defaults: StaffPanelVisualConfig = {
      title: this.localeService.t(locale, 'staff.panel_title', { 'ticket.id': ticketId }),
      description: this.localeService.t(locale, 'staff.panel_body'),
      accentColor: '#2563eb',
      displayMode:
        raw.displayMode || (controls.staffPanelMode === 'select' ? 'select' : 'buttons'),
      selectPlaceholder:
        raw.selectPlaceholder || this.localeService.t(locale, 'staff.select_placeholder'),
      actionOrder:
        raw.actionOrder && raw.actionOrder.length > 0
          ? raw.actionOrder
          : [
              'addMember',
              'removeMember',
              'notifyUser',
              'renameTicket',
              'unclaimTicket',
              'downloadHtml',
            ],
      items: {
        addMember: {
          enabled: controls.staffActions.addMember,
          label: this.localeService.t(locale, 'staff.act_add'),
          description: this.localeService.t(locale, 'staff.desc_add'),
          emoji: this.defaultEmoji(controls, 'addMember', 'add_member'),
          style: 'success',
          row: 1,
        },
        removeMember: {
          enabled: controls.staffActions.removeMember,
          label: this.localeService.t(locale, 'staff.act_remove'),
          description: this.localeService.t(locale, 'staff.desc_remove'),
          emoji: this.defaultEmoji(controls, 'removeMember', 'remove_member'),
          style: 'danger',
          row: 1,
        },
        notifyUser: {
          enabled: controls.staffActions.notifyUser,
          label: this.localeService.t(locale, 'staff.act_notify'),
          description: this.localeService.t(locale, 'staff.desc_notify'),
          emoji: this.defaultEmoji(controls, 'notifyUser', 'notify'),
          style: 'primary',
          row: 1,
        },
        renameTicket: {
          enabled: controls.staffActions.renameTicket ?? true,
          label: this.localeService.t(locale, 'staff.act_rename'),
          description: this.localeService.t(locale, 'staff.desc_rename'),
          emoji: this.defaultEmoji(controls, 'renameTicket', 'rename'),
          style: 'secondary',
          row: 2,
        },
        unclaimTicket: {
          enabled: controls.staffActions.unclaimTicket ?? true,
          label: this.localeService.t(locale, 'staff.act_unclaim'),
          description: this.localeService.t(locale, 'staff.desc_unclaim'),
          emoji: this.defaultEmoji(controls, 'unclaimTicket', 'unclaim'),
          style: 'secondary',
          row: 2,
        },
        downloadHtml: {
          enabled: controls.staffActions.downloadHtml,
          label: this.localeService.t(locale, 'staff.act_html'),
          description: this.localeService.t(locale, 'staff.desc_html'),
          emoji: this.defaultEmoji(controls, 'downloadHtml', 'download_html'),
          style: 'secondary',
          row: 2,
        },
      },
    };

    const mergedItems = { ...defaults.items };
    if (raw.items) {
      for (const k of Object.keys(defaults.items) as StaffActionKey[]) {
        if (raw.items[k]) {
          mergedItems[k] = {
            ...defaults.items[k],
            ...raw.items[k],
            emoji: raw.items[k].emoji || defaults.items[k].emoji,
          };
        }
      }
    }

    return {
      title: raw.title || defaults.title,
      description: raw.description || defaults.description,
      accentColor: raw.accentColor || defaults.accentColor,
      displayMode: raw.displayMode || defaults.displayMode,
      selectPlaceholder: raw.selectPlaceholder || defaults.selectPlaceholder,
      actionOrder: defaults.actionOrder,
      items: mergedItems,
    };
  }

  private resolveMessages(
    guildDoc: GuildDocument,
    panel: TicketPanelDocument | null,
    limits: PlanLimits,
    category?: TicketCategory
  ): Partial<TicketMessagesConfig> | undefined {
    if (!limits.allowCustomMessages) {
      return undefined;
    }
    const base =
      panel?.useCustomMessages && panel.ticketMessages
        ? { ...(guildDoc.ticketMessages || {}), ...panel.ticketMessages }
        : guildDoc.ticketMessages;
    if (category?.useCustomMessages && category.ticketMessages) {
      return {
        ...(base || {}),
        ...category.ticketMessages,
      };
    }
    return base;
  }

  private buildControlButton(
    customId: string,
    cfg: TicketActionButtonConfig,
    fallbackLabel: string,
    fallbackEmoji?: string,
    disabledOverride = false
  ): ButtonBuilder {
    const btn = new ButtonBuilder()
      .setCustomId(customId)
      .setStyle(this.mapButtonStyle(cfg.style));

    const label = (cfg.label || '').trim();
    const parsedEmoji = this.emojiHelper.parse(cfg.emoji || fallbackEmoji);

    if (parsedEmoji) {
      btn.setEmoji(parsedEmoji);
      if (label) {
        btn.setLabel(label.slice(0, 80));
      }
    } else {
      btn.setLabel((label || fallbackLabel).slice(0, 80));
    }

    if (disabledOverride) {
      btn.setDisabled(true);
    }

    return btn;
  }

  isStaff(
    member: GuildMember,
    panel: TicketPanelDocument | null,
    guildDoc: GuildDocument | null,
    extraRoleIds?: string[]
  ): boolean {
    if (member.permissions.has(PermissionFlagsBits.Administrator)) {
      return true;
    }
    const staffUserIds = new Set([
      ...(guildDoc?.staffUserIds || []),
      ...(panel?.staffUserIds || []),
    ]);
    if (staffUserIds.has(member.id)) {
      return true;
    }
    const staffRoleIds = new Set([
      ...(guildDoc?.staffRoleIds || []),
      ...(panel?.staffRoleIds || []),
      ...(extraRoleIds || []),
    ]);
    return member.roles.cache.some((role) => staffRoleIds.has(role.id));
  }

  private groupButtonsIntoRows(
    entries: Array<{ row?: number; button: ButtonBuilder }>
  ): ActionRowBuilder<ButtonBuilder>[] {
    if (entries.length === 0) return [];
    const buckets = new Map<number, ButtonBuilder[]>();
    for (const entry of entries) {
      const idx = Math.max(1, Math.min(5, Math.round(entry.row || 1)));
      const list = buckets.get(idx) || [];
      list.push(entry.button);
      buckets.set(idx, list);
    }
    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    const sortedKeys = Array.from(buckets.keys()).sort((a, b) => a - b);
    for (const key of sortedKeys) {
      const list = buckets.get(key) || [];
      for (let i = 0; i < list.length; i += 5) {
        if (rows.length >= 5) break;
        rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(...list.slice(i, i + 5)));
      }
    }
    return rows;
  }

  private canOperateClaimedTicket(
    actor: GuildMember,
    claimedById: string | undefined,
    controls: TicketControlsConfig
  ): boolean {
    if (!controls.lockToClaimer || !claimedById) return true;
    if (actor.id === claimedById) return true;
    return actor.permissions.has(PermissionFlagsBits.Administrator);
  }

  private async resolveAutoAddUserIds(
    guild: Guild,
    panel: TicketPanelDocument,
    guildDoc: GuildDocument,
    category?: TicketCategory
  ): Promise<string[]> {
    const excluded = new Set([
      ...guildDoc.excludeAutoAddUserIds,
      ...panel.excludeAutoAddUserIds,
      ...(category?.excludeAutoAddUserIds || []),
    ]);
    const targetUsers = new Set<string>([
      ...guildDoc.autoAddUserIds,
      ...panel.autoAddUserIds,
      ...(category?.autoAddUserIds || []),
    ]);

    const roleIds = new Set<string>([
      ...guildDoc.autoAddRoleIds,
      ...panel.autoAddRoleIds,
      ...(category?.autoAddRoleIds || []),
    ]);

    if (roleIds.size > 0) {
      await guild.members.fetch().catch(() => null);
      for (const roleId of roleIds) {
        const role = guild.roles.cache.get(roleId);
        if (!role) continue;
        for (const [memberId] of role.members) {
          targetUsers.add(memberId);
        }
      }
    }

    for (const ex of excluded) {
      targetUsers.delete(ex);
    }

    return Array.from(targetUsers);
  }

  private async sanitizeEmojiValue(raw?: string): Promise<string | undefined> {
    if (!raw) return undefined;
    const verified = await this.emojiHelper.resolveVerified(raw);
    if (!verified) {
      const parsed = this.emojiHelper.parse(raw);
      return parsed?.name ? this.botEmojiTag(parsed.name) : undefined;
    }
    if (!verified.id) return verified.name;
    return `<${verified.animated ? 'a' : ''}:${verified.name}:${verified.id}>`;
  }

  private async sanitizePanelEmojis(panel: TicketPanelDocument): Promise<TicketPanelDocument> {
    const clone = JSON.parse(JSON.stringify(panel)) as TicketPanelDocument;
    clone.contentButtonEmoji = await this.sanitizeEmojiValue(clone.contentButtonEmoji);
    for (const b of clone.contentButtons) {
      b.emoji = await this.sanitizeEmojiValue(b.emoji);
    }
    for (const o of clone.contentSelectOptions) {
      o.emoji = await this.sanitizeEmojiValue(o.emoji);
    }
    if (Array.isArray(clone.legacyActionRows)) {
      for (const row of clone.legacyActionRows) {
        for (const b of row.buttons) b.emoji = await this.sanitizeEmojiValue(b.emoji);
        for (const o of row.selectOptions) o.emoji = await this.sanitizeEmojiValue(o.emoji);
      }
    }
    for (const top of clone.v2Blocks) {
      if (top.kind === 'section') {
        top.buttonEmoji = await this.sanitizeEmojiValue(top.buttonEmoji);
      } else if (top.kind === 'action_row') {
        for (const b of top.buttons) b.emoji = await this.sanitizeEmojiValue(b.emoji);
        for (const o of top.selectOptions) o.emoji = await this.sanitizeEmojiValue(o.emoji);
      } else if (top.kind === 'container') {
        for (const ch of top.children) {
          if (ch.kind === 'section') {
            ch.buttonEmoji = await this.sanitizeEmojiValue(ch.buttonEmoji);
          } else if (ch.kind === 'action_row') {
            for (const b of ch.buttons) b.emoji = await this.sanitizeEmojiValue(b.emoji);
            for (const o of ch.selectOptions) o.emoji = await this.sanitizeEmojiValue(o.emoji);
          }
        }
      }
    }
    return clone;
  }

  async deployPanel(panel: TicketPanelDocument, channel: TextChannel): Promise<string> {
    const cleanPanel = await this.sanitizePanelEmojis(panel);
    const payload = await this.payloadBuilder.build(cleanPanel);
    const sent = await channel.send(payload);
    await TicketPanelModel.updateOne(
      { panelId: panel.panelId },
      { $set: { channelId: channel.id, messageId: sent.id, updatedAt: new Date() } }
    );
    return sent.id;
  }

  async openTicket(
    interaction: ButtonInteraction | StringSelectMenuInteraction,
    panelId: string,
    categoryKey: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }

    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );

    const panel = await TicketPanelModel.findOne({
      panelId,
      guildId: interaction.guild.id,
    }).lean();

    if (!panel) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.panel_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const category = panel.categories.find((c) => c.key === categoryKey);
    const effectiveMode =
      category?.deliveryMode && category.deliveryMode !== 'inherit'
        ? category.deliveryMode
        : panel.deliveryMode || guildDoc.defaultDeliveryMode || 'thread';

    if (effectiveMode === 'thread') {
      const parentId = category?.parentChannelId || panel.parentChannelId || interaction.channelId;
      const parentChannel =
        interaction.guild.channels.cache.get(parentId) ??
        (await interaction.guild.channels.fetch(parentId).catch(() => null));
      if (parentChannel && parentChannel.type === ChannelType.GuildAnnouncement) {
        const member = interaction.member as GuildMember;
        const canEdit =
          member.permissions.has(PermissionFlagsBits.ManageGuild) ||
          this.isStaff(member, panel, guildDoc, category?.staffRoleIds);
        const warning = this.messageBuilder.buildAnnouncementWarning(
          locale,
          panel.panelId,
          canEdit
        );
        await interaction.reply(warning);
        return;
      }
    }

    const quota = await this.planGuard.checkOpenTicketQuota(
      interaction.guild,
      interaction.user.id
    );
    const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);

    if (!quota.allowed) {
      const limitPayload = this.messageBuilder.build(
        locale,
        'limitReached',
        custom?.limitReached,
        {
          vars: {
            user: `<@${interaction.user.id}>`,
            'user.id': interaction.user.id,
            'user.username': interaction.user.username,
            'user.tag': interaction.user.tag,
            'user.name': interaction.user.globalName || interaction.user.username,
            server: interaction.guild.name,
            'server.id': interaction.guild.id,
            max: quota.max,
          },
          ephemeral: true,
        }
      );
      await interaction.reply(limitPayload);
      return;
    }

    const modalCfg = this.resolveModalConfig(guildDoc, panel, category);
    if (modalCfg) {
      const modal = this.modalService.buildCategoryModal(
        panel.panelId,
        category?.key || categoryKey,
        modalCfg.title,
        modalCfg.fields
      );
      await interaction.showModal(modal);
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await this.createTicketExecution(interaction, panel, guildDoc, locale, categoryKey);
  }

  async handleTicketModalSubmit(
    interaction: ModalSubmitInteraction,
    panelId: string,
    categoryKey: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const panel = await TicketPanelModel.findOne({
      panelId,
      guildId: interaction.guild.id,
    }).lean();
    if (!panel) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.panel_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const category = panel.categories.find((c) => c.key === categoryKey);
    const modalCfg = this.resolveModalConfig(guildDoc, panel, category);
    const answers = this.modalService.extractAnswers(
      interaction,
      modalCfg?.fields || []
    );
    await this.createTicketExecution(interaction, panel, guildDoc, locale, categoryKey, answers);
  }

  private formatTicketName(
    pattern: string | undefined,
    vars: { username: string; userId: string; ticketId: string; categoryKey: string }
  ): string {
    const safeUser = vars.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'user';
    const raw = (pattern || 'ticket-{user.username}-{ticket.id}')
      .replaceAll('{user.username}', safeUser)
      .replaceAll('{user}', safeUser)
      .replaceAll('{userid}', vars.userId)
      .replaceAll('{num}', vars.ticketId)
      .replaceAll('{ticket.id}', vars.ticketId)
      .replaceAll('{category}', vars.categoryKey.toLowerCase().replace(/[^a-z0-9-]/g, ''));
    return raw.slice(0, 95) || `ticket-${vars.ticketId}`;
  }

  private buildWelcomeControlRows(
    controls: TicketControlsConfig,
    locale: SupportedLocale,
    ticketId: string,
    claimedById?: string
  ): Array<ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>> {
    const order =
      controls.buttonOrder && controls.buttonOrder.length > 0
        ? controls.buttonOrder
        : (['claim', 'close', 'staffPanel'] as const);

    const claimDefEmoji = this.defaultEmoji(controls, 'claim', 'claim');
    const closeDefEmoji = this.defaultEmoji(controls, 'close', 'close');
    const staffDefEmoji = this.defaultEmoji(controls, 'staffPanel', 'staff');

    const controlRows: Array<ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>> = [];

    if (controls.controlsDisplayMode === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`leon_ticket:msg_act:${ticketId}:controls`)
        .setPlaceholder((controls.controlsSelectPlaceholder || 'Select ticket action...').slice(0, 150));

      const opts: StringSelectMenuOptionBuilder[] = [];
      for (const key of order) {
        if (key === 'claim' && controls.claim.enabled && !claimedById) {
          const opt = new StringSelectMenuOptionBuilder()
            .setLabel((controls.claim.label || this.localeService.t(locale, 'button.claim')).slice(0, 100))
            .setValue('claim');
          const em = this.emojiHelper.parse(controls.claim.emoji || claimDefEmoji);
          if (em) opt.setEmoji(em);
          opts.push(opt);
        } else if (key === 'close' && controls.close.enabled) {
          const opt = new StringSelectMenuOptionBuilder()
            .setLabel((controls.close.label || this.localeService.t(locale, 'button.close')).slice(0, 100))
            .setValue('close');
          const em = this.emojiHelper.parse(controls.close.emoji || closeDefEmoji);
          if (em) opt.setEmoji(em);
          opts.push(opt);
        } else if (key === 'staffPanel' && controls.staffPanel.enabled) {
          const opt = new StringSelectMenuOptionBuilder()
            .setLabel((controls.staffPanel.label || this.localeService.t(locale, 'button.staff_panel')).slice(0, 100))
            .setValue('staff_panel');
          const em = this.emojiHelper.parse(controls.staffPanel.emoji || staffDefEmoji);
          if (em) opt.setEmoji(em);
          opts.push(opt);
        }
      }
      if (opts.length > 0) {
        select.addOptions(opts);
        controlRows.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select));
      }
    } else {
      const controlEntries: Array<{ row?: number; button: ButtonBuilder }> = [];
      for (const key of order) {
        if (key === 'claim' && controls.claim.enabled) {
          controlEntries.push({
            row: controls.claim.row,
            button: this.buildControlButton(
              `leon_ticket:claim:${ticketId}`,
              controls.claim,
              this.localeService.t(locale, 'button.claim'),
              claimDefEmoji,
              Boolean(claimedById)
            ),
          });
        } else if (key === 'close' && controls.close.enabled) {
          controlEntries.push({
            row: controls.close.row,
            button: this.buildControlButton(
              `leon_ticket:close:${ticketId}`,
              controls.close,
              this.localeService.t(locale, 'button.close'),
              closeDefEmoji
            ),
          });
        } else if (key === 'staffPanel' && controls.staffPanel.enabled) {
          controlEntries.push({
            row: controls.staffPanel.row,
            button: this.buildControlButton(
              `leon_ticket:staff_panel:${ticketId}`,
              controls.staffPanel,
              this.localeService.t(locale, 'button.staff_panel'),
              staffDefEmoji
            ),
          });
        }
      }
      if (controlEntries.length === 0) {
        controlEntries.push({
          row: 1,
          button: this.buildControlButton(
            `leon_ticket:close:${ticketId}`,
            controls.close,
            this.localeService.t(locale, 'button.close'),
            closeDefEmoji
          ),
        });
      }
      controlRows.push(...this.groupButtonsIntoRows(controlEntries));
    }

    return controlRows;
  }

  private buildWelcomePayloadForTicket(args: {
    guild: Guild;
    guildDoc: GuildDocument;
    panel: TicketPanelDocument | null;
    category?: TicketCategory;
    controls: TicketControlsConfig;
    custom?: Partial<TicketMessagesConfig>;
    locale: SupportedLocale;
    ticketId: string;
    openerId: string;
    openerUsername: string;
    openerDisplay: string;
    claimedById?: string;
    formAnswersMarkdown?: string;
    extraVars?: Record<string, string | number | undefined>;
  }): BuiltDiscordMessage {
    const categoryLabel = args.category?.label || args.category?.key || 'support';
    const baseRaw =
      args.category?.useCustomWelcome && args.category.welcomeTemplate
        ? args.category.welcomeTemplate
        : args.custom?.welcome || {
            mode: 'v2' as const,
            accentColor: '#3080ff',
            title: args.category?.welcomeTitle || categoryLabel,
            body:
              args.category?.welcomeMessage ||
              this.localeService.t(args.locale, 'ticket.welcome_body', {
                user: `<@${args.openerId}>`,
                category: categoryLabel,
              }),
          };

    const claimLine = args.claimedById
      ? `\n-# ${this.localeService.t(args.locale, 'ticket.claimed_status', { user: `<@${args.claimedById}>` })}`
      : '';
    const welcomeRaw =
      claimLine && !baseRaw.body.includes('{staff}')
        ? { ...baseRaw, body: `${baseRaw.body}${claimLine}` }
        : baseRaw;

    const welcomeVars: Record<string, string | number | undefined> = {
      user: `<@${args.openerId}>`,
      'user.id': args.openerId,
      'user.username': args.openerUsername,
      'user.name': args.openerDisplay,
      category: categoryLabel,
      title: args.category?.welcomeTitle || categoryLabel,
      'ticket.id': args.ticketId,
      server: args.guild.name,
      'server.id': args.guild.id,
      staff: args.claimedById ? `<@${args.claimedById}>` : '-',
      ...(args.extraVars || {}),
    };

    const controlRows = this.buildWelcomeControlRows(
      args.controls,
      args.locale,
      args.ticketId,
      args.claimedById
    );

    return this.messageBuilder.build(args.locale, 'welcome', welcomeRaw, {
      vars: welcomeVars,
      controlRows,
      formAnswersMarkdown: args.formAnswersMarkdown,
      ticketContext: { ticketId: args.ticketId },
    });
  }

  private async refreshWelcomeMessageClaimState(args: {
    guild: Guild;
    guildDoc: GuildDocument;
    panel: TicketPanelDocument | null;
    ticket: {
      ticketId: string;
      channelId: string;
      welcomeMessageId?: string;
      openerId: string;
      categoryKey: string;
    };
    claimedById?: string;
    locale: SupportedLocale;
    limits: PlanLimits;
    directMessage?: { editable?: boolean; edit: (payload: Record<string, unknown>) => Promise<unknown> } | null;
  }): Promise<void> {
    const category = args.panel?.categories.find((c) => c.key === args.ticket.categoryKey);
    const controls = this.resolveControls(args.guildDoc, args.panel, args.locale, category);
    const custom = this.resolveMessages(args.guildDoc, args.panel, args.limits, category);
    const openerUser = await args.guild.client.users.fetch(args.ticket.openerId).catch(() => null);

    const payload = this.buildWelcomePayloadForTicket({
      guild: args.guild,
      guildDoc: args.guildDoc,
      panel: args.panel,
      category,
      controls,
      custom,
      locale: args.locale,
      ticketId: args.ticket.ticketId,
      openerId: args.ticket.openerId,
      openerUsername: openerUser?.username || args.ticket.openerId,
      openerDisplay: openerUser?.globalName || openerUser?.username || args.ticket.openerId,
      claimedById: args.claimedById,
    });

    const editBody: Record<string, unknown> = {
      content: payload.content ?? null,
      embeds: payload.embeds ?? [],
      components: payload.components ?? [],
    };
    if (payload.flags) {
      editBody.flags = payload.flags;
    }

    if (args.directMessage?.editable && !args.ticket.welcomeMessageId) {
      await args.directMessage.edit(editBody).catch(() => null);
      return;
    }

    const channel =
      args.guild.channels.cache.get(args.ticket.channelId) ??
      (await args.guild.channels.fetch(args.ticket.channelId).catch(() => null));
    if (channel && (channel.isThread() || channel.type === ChannelType.GuildText)) {
      if (args.ticket.welcomeMessageId) {
        const msg = await (channel as TextChannel | ThreadChannel).messages
          .fetch(args.ticket.welcomeMessageId)
          .catch(() => null);
        if (msg?.editable) {
          await msg.edit(editBody).catch(() => null);
          return;
        }
      }
      if (args.directMessage?.editable) {
        await args.directMessage.edit(editBody).catch(() => null);
      }
    }
  }

  private async createTicketExecution(
    interaction: ButtonInteraction | StringSelectMenuInteraction | ModalSubmitInteraction,
    panel: TicketPanelDocument,
    guildDoc: GuildDocument,
    locale: SupportedLocale,
    categoryKey: string,
    modalAnswers?: ExtractedModalAnswers
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) return;

    const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
    const category = panel.categories.find((c) => c.key === categoryKey);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const categoryLabel = category?.label || categoryKey;
    const openerDisplay = interaction.user.globalName || interaction.user.username;
    const ticketId = crypto.randomUUID().slice(0, 8);
    const deliveryMode =
      category?.deliveryMode && category.deliveryMode !== 'inherit'
        ? category.deliveryMode
        : panel.deliveryMode || guildDoc.defaultDeliveryMode || 'thread';

    const welcomeVars: Record<string, string | number | undefined> = {
      user: `<@${interaction.user.id}>`,
      'user.id': interaction.user.id,
      'user.username': interaction.user.username,
      'user.tag': interaction.user.tag,
      'user.name': openerDisplay,
      category: categoryLabel,
      title: category?.welcomeTitle || categoryLabel,
      'ticket.id': ticketId,
      server: interaction.guild.name,
      'server.id': interaction.guild.id,
      ...(modalAnswers?.vars || {}),
    };

    const autoAddUsers = await this.resolveAutoAddUserIds(interaction.guild, panel, guildDoc, category);
    const controls = this.resolveControls(guildDoc, panel, locale, category);
    const welcomePayload = this.buildWelcomePayloadForTicket({
      guild: interaction.guild,
      guildDoc,
      panel,
      category,
      controls,
      custom,
      locale,
      ticketId,
      openerId: interaction.user.id,
      openerUsername: interaction.user.username,
      openerDisplay,
      formAnswersMarkdown: modalAnswers?.summaryMarkdown,
      extraVars: {
        'user.tag': interaction.user.tag,
        ...(modalAnswers?.vars || {}),
      },
    });

    const channelName = this.formatTicketName(
      category?.ticketNamePattern || controls.ticketNamePattern,
      {
        username: interaction.user.username,
        userId: interaction.user.id,
        ticketId,
        categoryKey,
      }
    );

    const extraStaffRoles = new Set([
      ...guildDoc.staffRoleIds,
      ...panel.staffRoleIds,
      ...(category?.staffRoleIds || []),
    ]);
    const shouldPingStaff = Boolean(category?.pingStaffOnOpen ?? controls.pingStaffOnOpen);

    let createdChannelId = '';
    let welcomeMessageId: string | undefined;

    try {
      if (deliveryMode === 'category') {
        const staffUsers = new Set([...guildDoc.staffUserIds, ...panel.staffUserIds]);

        const overwrites: OverwriteResolvable[] = [
          {
            id: interaction.guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.ReadMessageHistory,
            ],
          },
        ];

        for (const roleId of extraStaffRoles) {
          overwrites.push({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ManageMessages,
              PermissionFlagsBits.ReadMessageHistory,
            ],
          });
        }

        for (const userId of staffUsers) {
          overwrites.push({
            id: userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ManageMessages,
              PermissionFlagsBits.ReadMessageHistory,
            ],
          });
        }

        const channel = await interaction.guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: category?.categoryId || panel.categoryId || guildDoc.defaultCategoryId,
          permissionOverwrites: overwrites,
        });

        createdChannelId = channel.id;
        const sentWelcome = await channel.send(welcomePayload);
        welcomeMessageId = sentWelcome.id;

        const pings: string[] = [];
        if (shouldPingStaff) {
          for (const rId of extraStaffRoles) pings.push(`<@&${rId}>`);
        }
        for (const uId of autoAddUsers) pings.push(`<@${uId}>`);
        if (pings.length > 0) {
          await channel.send({ content: pings.slice(0, 20).join(' ') }).catch(() => null);
        }
      } else {
        const parentId =
          category?.parentChannelId || panel.parentChannelId || interaction.channelId;
        if (!parentId) throw new Error('Missing parent channel');
        const parentChannel =
          interaction.guild.channels.cache.get(parentId) ??
          (await interaction.guild.channels.fetch(parentId).catch(() => null));
        if (!parentChannel || parentChannel.type !== ChannelType.GuildText) {
          throw new Error('Parent channel is not a guild text channel');
        }

        const thread = await parentChannel.threads.create({
          name: channelName,
          type: ChannelType.PrivateThread,
          autoArchiveDuration: ThreadAutoArchiveDuration.ThreeDays,
          invitable: false,
        });

        createdChannelId = thread.id;
        await thread.members.add(interaction.user.id).catch(() => null);
        for (const userId of autoAddUsers) {
          await thread.members.add(userId).catch(() => null);
        }

        const sentWelcome = await thread.send(welcomePayload);
        welcomeMessageId = sentWelcome.id;
        if (shouldPingStaff && extraStaffRoles.size > 0) {
          await thread
            .send({
              content: Array.from(extraStaffRoles)
                .slice(0, 15)
                .map((r) => `<@&${r}>`)
                .join(' '),
            })
            .catch(() => null);
        }
      }
    } catch {
      const failedPayload = this.messageBuilder.build(
        locale,
        'createFailed',
        custom?.createFailed,
        {
          vars: welcomeVars,
        }
      );
      await interaction.editReply({
        content: failedPayload.content,
        embeds: failedPayload.embeds,
        components: failedPayload.components,
        flags: failedPayload.flags,
      });
      return;
    }

    await TicketModel.create({
      ticketId,
      guildId: interaction.guild.id,
      panelId: panel.panelId,
      channelId: createdChannelId,
      deliveryMode,
      openerId: interaction.user.id,
      categoryKey,
      welcomeMessageId,
      status: 'open',
    });

    await this.eventLogger.log(
      interaction.guild.id,
      'ticket_opened',
      interaction.user.id,
      interaction.user.username,
      `Opened ticket ${ticketId} (${categoryLabel})`
    );

    const openedTpl = this.messageBuilder.resolveTemplate(
      locale,
      'openedReply',
      custom?.openedReply
    );
    const openedBtnLabel =
      openedTpl.buttonLabel || this.localeService.t(locale, 'button.go_to_ticket');
    const goEmoji = this.emojiHelper.parse(this.defaultEmoji(controls, 'goToTicket', 'go_to_ticket'));
    const jumpUrl = `https://discord.com/channels/${interaction.guild.id}/${createdChannelId}`;
    const goBtn = new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel(openedBtnLabel.slice(0, 80))
      .setURL(jumpUrl);
    if (goEmoji) goBtn.setEmoji(goEmoji);

    const openedPayload = this.messageBuilder.build(
      locale,
      'openedReply',
      custom?.openedReply,
      {
        vars: {
          ...welcomeVars,
          channel: `<#${createdChannelId}>`,
        },
        buttons: [goBtn],
        ticketContext: { ticketId, jumpUrl },
      }
    );

    await interaction.editReply({
      content: openedPayload.content,
      embeds: openedPayload.embeds,
      components: openedPayload.components,
      flags: openedPayload.flags,
    });
  }

  async openStaffPanel(interaction: ButtonInteraction, ticketId: string): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    if (!this.isStaff(interaction.member as GuildMember, panel, guildDoc, category?.staffRoleIds)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const controls = this.resolveControls(guildDoc, panel, locale, category);
    const visual = this.resolveStaffPanelVisual(controls, locale, ticketId);

    const actionMap: Record<StaffActionKey, { actionSlug: string }> = {
      addMember: { actionSlug: 'add' },
      removeMember: { actionSlug: 'remove' },
      notifyUser: { actionSlug: 'notify' },
      renameTicket: { actionSlug: 'rename' },
      unclaimTicket: { actionSlug: 'unclaim' },
      downloadHtml: { actionSlug: 'html' },
    };

    const enabledKeys = visual.actionOrder.filter((k) => visual.items[k]?.enabled);

    const titleRendered = this.templateEngine.render(visual.title, {
      'ticket.id': ticketId,
      server: interaction.guild.name,
    });
    const descRendered = this.templateEngine.render(visual.description, {
      'ticket.id': ticketId,
      server: interaction.guild.name,
    });

    const container = new ContainerBuilder()
      .setAccentColor(this.parseColorHex(visual.accentColor))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## ${titleRendered}\n${descRendered}`)
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

    if (visual.displayMode === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`leon_ticket:staff_select:${ticketId}`)
        .setPlaceholder(visual.selectPlaceholder.slice(0, 150));

      const opts = enabledKeys.map((k) => {
        const cfg = visual.items[k];
        const builder = new StringSelectMenuOptionBuilder()
          .setLabel((cfg.label || k).slice(0, 100))
          .setValue(actionMap[k].actionSlug);
        if (cfg.description) builder.setDescription(cfg.description.slice(0, 100));
        const em = this.emojiHelper.parse(cfg.emoji);
        if (em) builder.setEmoji(em);
        return builder;
      });
      if (opts.length === 0) {
        opts.push(
          new StringSelectMenuOptionBuilder()
            .setLabel(this.localeService.t(locale, 'staff.act_html'))
            .setValue('html')
        );
      }
      select.addOptions(opts);
      container.addActionRowComponents(
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)
      );
    } else if (visual.displayMode === 'sections') {
      for (const k of enabledKeys) {
        const cfg = visual.items[k];
        const btn = this.buildControlButton(
          `leon_ticket:staff_act:${actionMap[k].actionSlug}:${ticketId}`,
          {
            enabled: true,
            label: cfg.label,
            emoji: cfg.emoji,
            style: cfg.style,
          },
          cfg.label
        );
        container.addSectionComponents(
          new SectionBuilder()
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                `**${cfg.label}**${cfg.description ? `\n-# ${cfg.description}` : ''}`
              )
            )
            .setButtonAccessory(btn)
        );
      }
    } else {
      const buttonEntries = enabledKeys.map((k) => {
        const cfg = visual.items[k];
        return {
          row: cfg.row || 1,
          button: this.buildControlButton(
            `leon_ticket:staff_act:${actionMap[k].actionSlug}:${ticketId}`,
            {
              enabled: true,
              label: cfg.label,
              emoji: cfg.emoji,
              style: cfg.style,
            },
            cfg.label
          ),
        };
      });
      for (const row of this.groupButtonsIntoRows(buttonEntries)) {
        container.addActionRowComponents(row);
      }
    }

    await interaction.reply({
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      components: [container],
    });
  }

  async handleStaffAction(
    interaction: ButtonInteraction | StringSelectMenuInteraction,
    action: string,
    ticketId: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const actor = interaction.member as GuildMember;
    if (!this.isStaff(actor, panel, guildDoc, category?.staffRoleIds)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (action === 'rename') {
      const channel =
        interaction.guild.channels.cache.get(ticket.channelId) ??
        (await interaction.guild.channels.fetch(ticket.channelId).catch(() => null));
      const modal = this.modalService.buildRenameModal(
        ticketId,
        this.localeService.t(locale, 'staff.rename_title'),
        this.localeService.t(locale, 'staff.rename_label'),
        channel?.name || `ticket-${ticketId}`
      );
      await interaction.showModal(modal);
      return;
    }

    if (action === 'unclaim') {
      await TicketModel.updateOne({ ticketId }, { $unset: { claimedById: 1 } });
      const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
      await this.refreshWelcomeMessageClaimState({
        guild: interaction.guild,
        guildDoc,
        panel,
        ticket,
        claimedById: undefined,
        locale,
        limits,
      });
      await interaction.reply({
        content: this.localeService.t(locale, 'staff.unclaimed', {
          staff: `<@${actor.id}>`,
        }),
      });
      return;
    }

    if (action === 'add' || action === 'remove') {
      const promptText = this.localeService.t(
        locale,
        action === 'add' ? 'staff.pick_add' : 'staff.pick_remove'
      );
      const userSelect = new UserSelectMenuBuilder()
        .setCustomId(`leon_ticket:staff_pick_${action}:${ticketId}`)
        .setMinValues(1)
        .setMaxValues(5);

      await interaction.reply({
        content: promptText,
        components: [new ActionRowBuilder<UserSelectMenuBuilder>().addComponents(userSelect)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (action === 'notify') {
      const opener = await interaction.guild.client.users.fetch(ticket.openerId).catch(() => null);
      if (!opener) {
        await interaction.reply({
          content: this.localeService.t(locale, 'staff.notify_failed', { user: `<@${ticket.openerId}>` }),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
      const custom = this.resolveMessages(guildDoc, panel, limits, category);
      const controls = this.resolveControls(guildDoc, panel, locale, category);
      const jumpUrl = `https://discord.com/channels/${interaction.guild.id}/${ticket.channelId}`;
      const notifyTpl = this.messageBuilder.resolveTemplate(
        locale,
        'staffNotify',
        custom?.staffNotify
      );
      const goBtn = new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel((notifyTpl.buttonLabel || this.localeService.t(locale, 'button.go_to_ticket')).slice(0, 80))
        .setURL(jumpUrl);
      const goEmoji = this.emojiHelper.parse(this.defaultEmoji(controls, 'goToTicket', 'go_to_ticket'));
      if (goEmoji) goBtn.setEmoji(goEmoji);

      const dmPayload = this.messageBuilder.build(
        locale,
        'staffNotify',
        custom?.staffNotify,
        {
          vars: {
            staff: `<@${actor.id}>`,
            'staff.username': actor.user.username,
            user: `<@${ticket.openerId}>`,
            'user.id': ticket.openerId,
            'ticket.id': ticketId,
            category: ticket.categoryKey,
            channel: `<#${ticket.channelId}>`,
            server: interaction.guild.name,
            'server.id': interaction.guild.id,
          },
          buttons: [goBtn],
          ticketContext: { ticketId, jumpUrl },
        }
      );

      const ok = await opener
        .send(dmPayload)
        .then(() => true)
        .catch(() => false);

      await interaction.reply({
        content: this.localeService.t(locale, ok ? 'staff.notify_sent' : 'staff.notify_failed', {
          user: `<@${ticket.openerId}>`,
        }),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (action === 'html') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const channel =
        interaction.guild.channels.cache.get(ticket.channelId) ??
        (await interaction.guild.channels.fetch(ticket.channelId).catch(() => null));
      if (!channel || (!channel.isThread() && channel.type !== ChannelType.GuildText)) {
        await interaction.editReply({ content: this.localeService.t(locale, 'error.ticket_not_found') });
        return;
      }

      const openerUser = await interaction.guild.client.users
        .fetch(ticket.openerId)
        .catch(() => null);
      const openerName = openerUser?.globalName || openerUser?.username || ticket.openerId;
      const localExport = await this.transcriptService.buildLocalHtmlOnly(
        channel as TextChannel | ThreadChannel,
        interaction.guild,
        ticket,
        actor,
        openerName
      );

      const container = new ContainerBuilder()
        .setAccentColor(0xf59e0b)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `## ${this.localeService.t(locale, 'staff.html_title', { 'ticket.id': ticketId })}\n${this.localeService.t(locale, 'staff.html_local_only_notice')}`
          )
        )
        .addFileComponents(new FileBuilder().setURL(`attachment://${localExport.fileName}`));

      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        files: [new AttachmentBuilder(Buffer.from(localExport.html, 'utf8'), { name: localExport.fileName })],
      });
    }
  }

  async handleRenameModalSubmit(
    interaction: ModalSubmitInteraction,
    ticketId: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const newName = interaction.fields.getTextInputValue('new_name').trim().slice(0, 95);
    const channel =
      interaction.guild.channels.cache.get(ticket.channelId) ??
      (await interaction.guild.channels.fetch(ticket.channelId).catch(() => null));

    if (channel && (channel.isThread() || channel.type === ChannelType.GuildText)) {
      await channel.setName(newName).catch(() => null);
    }

    await interaction.reply({
      content: this.localeService.t(locale, 'staff.renamed', { name: newName }),
      flags: MessageFlags.Ephemeral,
    });
  }

  async handleStaffUserPick(
    interaction: UserSelectMenuInteraction,
    mode: 'add' | 'remove',
    ticketId: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    if (!this.isStaff(interaction.member as GuildMember, panel, guildDoc, category?.staffRoleIds)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channel =
      interaction.guild.channels.cache.get(ticket.channelId) ??
      (await interaction.guild.channels.fetch(ticket.channelId).catch(() => null));
    if (!channel) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const targetIds = interaction.values;
    for (const uid of targetIds) {
      if (channel.isThread()) {
        if (mode === 'add') {
          await (channel as ThreadChannel).members.add(uid).catch(() => null);
        } else {
          await (channel as ThreadChannel).members.remove(uid).catch(() => null);
        }
      } else if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites
          .edit(uid, {
            ViewChannel: mode === 'add',
            SendMessages: mode === 'add',
            ReadMessageHistory: mode === 'add',
          })
          .catch(() => null);
      }

      if (mode === 'remove' && uid === ticket.openerId) {
        await TicketModel.updateOne(
          { ticketId },
          { $set: { status: 'closed', closedAt: new Date() } }
        ).catch(() => null);
      }
    }

    await this.eventLogger.log(
      interaction.guild.id,
      mode === 'add' ? 'ticket_member_added' : 'ticket_member_removed',
      interaction.user.id,
      interaction.user.username,
      `${mode === 'add' ? 'Added' : 'Removed'} ${targetIds.join(', ')} on ticket ${ticketId}`
    );

    const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const msgKey = mode === 'add' ? 'memberAdded' : 'memberRemoved';
    const memberPayload = this.messageBuilder.build(locale, msgKey, custom?.[msgKey], {
      vars: {
        user: targetIds.map((id) => `<@${id}>`).join(', '),
        staff: `<@${interaction.user.id}>`,
        'staff.username': interaction.user.username,
        'ticket.id': ticketId,
        category: ticket.categoryKey,
        channel: `<#${ticket.channelId}>`,
        server: interaction.guild.name,
        'server.id': interaction.guild.id,
      },
      ticketContext: { ticketId },
      ephemeral: true,
    });

    await interaction.reply(memberPayload);
  }

  async claimTicket(interaction: ButtonInteraction, ticketId: string): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );

    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const member = interaction.member as GuildMember;
    if (!this.isStaff(member, panel, guildDoc, category?.staffRoleIds)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const claimedTicket = await TicketModel.findOneAndUpdate(
      {
        ticketId,
        guildId: interaction.guild.id,
        status: 'open',
        $or: [{ claimedById: { $exists: false } }, { claimedById: null }, { claimedById: '' }],
      },
      { $set: { claimedById: interaction.user.id } },
      { new: true }
    ).lean();

    if (!claimedTicket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'ticket.already_claimed', {
          user: ticket.claimedById ? `<@${ticket.claimedById}>` : '-',
        }),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await this.eventLogger.log(
      interaction.guild.id,
      'ticket_claimed',
      interaction.user.id,
      interaction.user.username,
      `Claimed ticket ${ticketId}`
    );

    const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const controls = this.resolveControls(guildDoc, panel, locale, category);
    await this.refreshWelcomeMessageClaimState({
      guild: interaction.guild,
      guildDoc,
      panel,
      ticket: claimedTicket,
      claimedById: interaction.user.id,
      locale,
      limits,
      directMessage: interaction.message,
    });
    const jumpUrl = `https://discord.com/channels/${interaction.guild.id}/${ticket.channelId}`;
    const claimVars = {
      staff: `<@${interaction.user.id}>`,
      'staff.username': interaction.user.username,
      user: `<@${ticket.openerId}>`,
      'user.id': ticket.openerId,
      'ticket.id': ticketId,
      category: ticket.categoryKey,
      server: interaction.guild.name,
      channel: `<#${ticket.channelId}>`,
    };
    const claimedPayload = this.messageBuilder.build(locale, 'claimed', custom?.claimed, {
      vars: claimVars,
      ticketContext: { ticketId, jumpUrl },
    });

    await interaction.reply(claimedPayload);

    if (controls.notifyOpenerOnClaim && ticket.openerId !== interaction.user.id) {
      const opener = await interaction.guild.client.users.fetch(ticket.openerId).catch(() => null);
      if (opener) {
        const goBtn = new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setLabel(this.localeService.t(locale, 'button.go_to_ticket'))
          .setURL(jumpUrl);
        const dmPayload = this.messageBuilder.build(locale, 'claimed', custom?.claimed, {
          vars: claimVars,
          buttons: [goBtn],
          ticketContext: { ticketId, jumpUrl },
        });
        await opener.send(dmPayload).catch(() => null);
      }
    }
  }

  async switchPanelToCategory(interaction: ButtonInteraction, panelId: string): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const panel = await TicketPanelModel.findOne({
      panelId,
      guildId: interaction.guild.id,
    }).lean();
    if (!panel) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.panel_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const member = interaction.member as GuildMember;
    if (
      !member.permissions.has(PermissionFlagsBits.ManageGuild) &&
      !this.isStaff(member, panel, guildDoc)
    ) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await TicketPanelModel.updateOne(
      { panelId, guildId: interaction.guild.id },
      { $set: { deliveryMode: 'category', updatedAt: new Date() } }
    );
    await interaction.reply({
      content: this.localeService.t(locale, 'announce.switched'),
      flags: MessageFlags.Ephemeral,
    });
  }

  async handleCloseRequest(interaction: ButtonInteraction): Promise<void> {
    if (!interaction.guild || !interaction.member) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({
      guildId: interaction.guild.id,
      channelId: interaction.channelId,
      status: { $in: ['open', 'locked'] },
    }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const controls = this.resolveControls(guildDoc, panel, locale, category);
    const actor = interaction.member as GuildMember;
    const staff = this.isStaff(actor, panel, guildDoc, category?.staffRoleIds);

    if (controls.staffOnlyClose && !staff) {
      await interaction.reply({
        content: this.localeService.t(locale, 'ticket.closed_by_staff_only'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!this.canOperateClaimedTicket(actor, ticket.claimedById, controls)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'ticket.locked_by_claimer', {
          user: `<@${ticket.claimedById}>`,
        }),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (controls.requireCloseReason) {
      const modal = this.modalService.buildCloseReasonModal(
        ticket.ticketId,
        this.localeService.t(locale, 'close.reason_title'),
        this.localeService.t(locale, 'close.reason_label')
      );
      await interaction.showModal(modal);
      return;
    }

    if (controls.requireCloseConfirm) {
      const container = new ContainerBuilder()
        .setAccentColor(0xf59e0b)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `## ${this.localeService.t(locale, 'close.confirm_title')}\n${this.localeService.t(locale, 'close.confirm_body')}`
          )
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        )
        .addActionRowComponents(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId(`leon_ticket:close_confirm:${ticket.ticketId}`)
              .setLabel(this.localeService.t(locale, 'close.confirm_btn'))
              .setStyle(ButtonStyle.Danger)
          )
        );
      await interaction.reply({
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        components: [container],
      });
      return;
    }

    const res = await this.closeTicketByChannel(
      interaction.guild,
      interaction.channelId,
      actor,
      locale
    );
    await interaction.reply(res.payload);
  }

  async handleCloseConfirm(interaction: ButtonInteraction, ticketId: string): Promise<void> {
    if (!interaction.guild || !interaction.member) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const res = await this.closeTicketByChannel(
      interaction.guild,
      interaction.channelId,
      interaction.member as GuildMember,
      locale,
      undefined,
      ticketId
    );
    await interaction.reply(res.payload);
  }

  async handleCloseReasonSubmit(
    interaction: ModalSubmitInteraction,
    ticketId: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member || !interaction.channelId) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const reason = interaction.fields.getTextInputValue('reason').trim();
    const res = await this.closeTicketByChannel(
      interaction.guild,
      interaction.channelId,
      interaction.member as GuildMember,
      locale,
      reason,
      ticketId
    );
    await interaction.reply(res.payload);
  }

  async softCloseTicket(
    guild: Guild,
    channelId: string,
    actor: GuildMember,
    locale: SupportedLocale,
    reason?: string
  ): Promise<{ ok: boolean; payload: BuiltDiscordMessage }> {
    const ticket = await TicketModel.findOne({
      guildId: guild.id,
      channelId,
      status: { $in: ['open', 'locked'] },
    }).lean();

    if (!ticket) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'error.ticket_not_found'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    if (ticket.status === 'locked') {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'ticket.already_locked'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    const guildDoc = await this.guildService.ensure(guild.id, guild.ownerId, guild.name);
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const limits = await this.planGuard.getGuildLimits(guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const controls = this.resolveControls(guildDoc, panel, locale, category);

    if (actor.id !== ticket.openerId && !this.isStaff(actor, panel, guildDoc, category?.staffRoleIds)) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'error.no_permission'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    const channel =
      guild.channels.cache.get(channelId) ??
      (await guild.channels.fetch(channelId).catch(() => null));

    if (channel) {
      if (channel.isThread()) {
        await (channel as ThreadChannel).setLocked(true).catch(() => null);
        if (controls.renameOnClose !== false && !channel.name.startsWith('closed-')) {
          await (channel as ThreadChannel)
            .setName(`closed-${channel.name}`.slice(0, 100))
            .catch(() => null);
        }
      } else if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites
          .edit(ticket.openerId, {
            ViewChannel: true,
            SendMessages: false,
            ReadMessageHistory: true,
          })
          .catch(() => null);
        if (controls.renameOnClose !== false && !channel.name.startsWith('closed-')) {
          await channel.setName(`closed-${channel.name}`.slice(0, 100)).catch(() => null);
        }
      }
    }

    await TicketModel.updateOne(
      { ticketId: ticket.ticketId },
      { $set: { status: 'locked', closedAt: new Date(), ...(reason ? { closeReason: reason } : {}) } }
    );
    await this.eventLogger.log(
      guild.id,
      'ticket_closed',
      actor.id,
      actor.user.username,
      `Locked ticket ${ticket.ticketId}`
    );

    const reopenBtn = this.buildControlButton(
      `leon_ticket:reopen:${ticket.ticketId}`,
      controls.reopen || {
        enabled: true,
        label: this.localeService.t(locale, 'button.reopen'),
        style: 'success',
      },
      this.localeService.t(locale, 'button.reopen'),
      this.defaultEmoji(controls, 'reopen', 'reopen')
    );
    const deleteBtn = this.buildControlButton(
      `leon_ticket:delete:${ticket.ticketId}`,
      controls.deleteTicket || {
        enabled: true,
        label: this.localeService.t(locale, 'button.delete_ticket'),
        style: 'danger',
      },
      this.localeService.t(locale, 'button.delete_ticket'),
      this.defaultEmoji(controls, 'deleteTicket', 'delete')
    );
    const htmlBtn = new ButtonBuilder()
      .setCustomId(`leon_ticket:staff_act:html:${ticket.ticketId}`)
      .setLabel(this.localeService.t(locale, 'staff.act_html'))
      .setStyle(ButtonStyle.Secondary);
    const htmlEmoji = this.emojiHelper.parse(this.defaultEmoji(controls, 'downloadHtml', 'download_html'));
    if (htmlEmoji) htmlBtn.setEmoji(htmlEmoji);

    const closedEntries: Array<{ row?: number; button: ButtonBuilder }> = [];
    if (controls.reopen?.enabled !== false) {
      closedEntries.push({ row: controls.reopen?.row || 1, button: reopenBtn });
    }
    if (controls.deleteTicket?.enabled !== false) {
      closedEntries.push({ row: controls.deleteTicket?.row || 1, button: deleteBtn });
    }
    if (controls.staffActions.downloadHtml) {
      closedEntries.push({
        row: controls.staffPanelConfig?.items?.downloadHtml?.row || 1,
        button: htmlBtn,
      });
    }
    const closedRows = this.groupButtonsIntoRows(closedEntries);

    const jumpUrl = `https://discord.com/channels/${guild.id}/${channelId}`;
    const payload = this.messageBuilder.build(locale, 'ticketClosed', custom?.ticketClosed, {
      vars: {
        user: `<@${ticket.openerId}>`,
        'user.id': ticket.openerId,
        staff: `<@${actor.id}>`,
        'staff.username': actor.user.username,
        'ticket.id': ticket.ticketId,
        category: ticket.categoryKey,
        server: guild.name,
        'server.id': guild.id,
        channel: `<#${channelId}>`,
        reason: reason || '-',
      },
      controlRows: closedRows,
      ticketContext: { ticketId: ticket.ticketId, jumpUrl },
    });

    return { ok: true, payload };
  }

  async reopenTicket(interaction: ButtonInteraction, ticketId: string): Promise<void> {
    if (!interaction.guild || !interaction.member) {
      return;
    }
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const ticket = await TicketModel.findOne({ ticketId, guildId: interaction.guild.id }).lean();
    if (!ticket) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.ticket_not_found'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (ticket.status === 'open') {
      await interaction.reply({
        content: this.localeService.t(locale, 'ticket.not_locked'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const actor = interaction.member as GuildMember;
    if (!this.isStaff(actor, panel, guildDoc, category?.staffRoleIds)) {
      await interaction.reply({
        content: this.localeService.t(locale, 'error.no_permission'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channel =
      interaction.guild.channels.cache.get(ticket.channelId) ??
      (await interaction.guild.channels.fetch(ticket.channelId).catch(() => null));
    if (channel) {
      if (channel.isThread()) {
        await (channel as ThreadChannel).setArchived(false).catch(() => null);
        await (channel as ThreadChannel).setLocked(false).catch(() => null);
        if (channel.name.startsWith('closed-')) {
          await (channel as ThreadChannel)
            .setName(channel.name.replace(/^closed-/, '').slice(0, 100))
            .catch(() => null);
        }
      } else if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites
          .edit(ticket.openerId, {
            ViewChannel: true,
            SendMessages: true,
            AttachFiles: true,
            ReadMessageHistory: true,
          })
          .catch(() => null);
        if (channel.name.startsWith('closed-')) {
          await channel
            .setName(channel.name.replace(/^closed-/, '').slice(0, 100))
            .catch(() => null);
        }
      }
    }

    await TicketModel.updateOne(
      { ticketId: ticket.ticketId },
      { $set: { status: 'open' }, $unset: { closedAt: 1 } }
    );
    await this.eventLogger.log(
      interaction.guild.id,
      'ticket_opened',
      actor.id,
      actor.user.username,
      `Reopened ticket ${ticket.ticketId}`
    );

    const limits = await this.planGuard.getGuildLimits(interaction.guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const controls = this.resolveControls(guildDoc, panel, locale, category);
    const jumpUrl = `https://discord.com/channels/${interaction.guild.id}/${ticket.channelId}`;
    const reopenVars = {
      user: `<@${ticket.openerId}>`,
      'user.id': ticket.openerId,
      staff: `<@${actor.id}>`,
      'staff.username': actor.user.username,
      'ticket.id': ticket.ticketId,
      category: ticket.categoryKey,
      server: interaction.guild.name,
      'server.id': interaction.guild.id,
      channel: `<#${ticket.channelId}>`,
    };
    const payload = this.messageBuilder.build(locale, 'reopened', custom?.reopened, {
      vars: reopenVars,
      ticketContext: { ticketId: ticket.ticketId, jumpUrl },
    });

    await interaction.reply(payload);

    if (controls.notifyOpenerOnReopen && ticket.openerId !== actor.id) {
      const opener = await interaction.guild.client.users.fetch(ticket.openerId).catch(() => null);
      if (opener) {
        const goBtn = new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setLabel(this.localeService.t(locale, 'button.go_to_ticket'))
          .setURL(jumpUrl);
        const dmPayload = this.messageBuilder.build(locale, 'reopened', custom?.reopened, {
          vars: reopenVars,
          buttons: [goBtn],
          ticketContext: { ticketId: ticket.ticketId, jumpUrl },
        });
        await opener.send(dmPayload).catch(() => null);
      }
    }
  }

  async deleteTicketByChannel(
    guild: Guild,
    channelId: string,
    actor: GuildMember,
    locale: SupportedLocale,
    reason?: string
  ): Promise<{ ok: boolean; payload: BuiltDiscordMessage }> {
    const ticket = await TicketModel.findOne({
      guildId: guild.id,
      channelId,
      status: { $in: ['open', 'locked'] },
    }).lean();

    if (!ticket) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'error.ticket_not_found'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    const guildDoc = await this.guildService.ensure(guild.id, guild.ownerId, guild.name);
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const limits = await this.planGuard.getGuildLimits(guild.id);
    const custom = this.resolveMessages(guildDoc, panel, limits, category);
    const controls = this.resolveControls(guildDoc, panel, locale, category);
    const staff = this.isStaff(actor, panel, guildDoc, category?.staffRoleIds);

    if (controls.staffOnlyClose && !staff) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'ticket.closed_by_staff_only'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }
    if (actor.id !== ticket.openerId && !staff) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'error.no_permission'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    const channel =
      guild.channels.cache.get(channelId) ??
      (await guild.channels.fetch(channelId).catch(() => null));
    const openerUser = await guild.client.users.fetch(ticket.openerId).catch(() => null);
    const openerName = openerUser?.globalName || openerUser?.username || ticket.openerId;

    let captured: Awaited<ReturnType<TranscriptService['capture']>> | null = null;
    let htmlOnly: { html: string; fileName: string } | null = null;
    if (channel && (channel.isThread() || channel.type === ChannelType.GuildText)) {
      if (limits.allowTranscripts) {
        const retentionHours = limits.transcriptRetentionHours ?? 24;
        captured = await this.transcriptService
          .capture(
            channel as TextChannel | ThreadChannel,
            guild,
            ticket,
            actor,
            openerName,
            retentionHours
          )
          .catch(() => null);
      } else {
        htmlOnly = await this.transcriptService
          .buildLocalHtmlOnly(
            channel as TextChannel | ThreadChannel,
            guild,
            ticket,
            actor,
            openerName
          )
          .catch(() => null);
      }
    }

    await TicketModel.updateOne(
      { ticketId: ticket.ticketId },
      {
        $set: {
          status: 'closed',
          closedAt: new Date(),
          ...(reason ? { closeReason: reason } : {}),
          ...(captured?.transcriptId ? { transcriptId: captured.transcriptId } : {}),
        },
      }
    );
    await this.eventLogger.log(
      guild.id,
      'ticket_closed',
      actor.id,
      actor.user.username,
      `Closed ticket ${ticket.ticketId}`
    );

    const vars = {
      user: `<@${ticket.openerId}>`,
      'user.id': ticket.openerId,
      'user.username': openerUser?.username || ticket.openerId,
      'user.tag': openerUser?.tag || ticket.openerId,
      'user.name': openerName,
      staff: `<@${actor.id}>`,
      'staff.username': actor.user.username,
      'ticket.id': ticket.ticketId,
      category: ticket.categoryKey,
      server: guild.name,
      'server.id': guild.id,
      channel: `<#${channelId}>`,
      'channel.name': channel?.name || ticket.ticketId,
      'transcript.url': captured?.url || '',
      reason: reason || '-',
    };

    const transcriptBtnLabel = this.localeService.t(locale, 'button.view_transcript');
    const transcriptEmoji = this.emojiHelper.parse(
      this.defaultEmoji(controls, 'viewTranscript', 'transcript')
    );
    const transcriptButtons =
      limits.allowTranscripts && captured?.url
        ? [
            (() => {
              const btn = new ButtonBuilder()
                .setStyle(ButtonStyle.Link)
                .setLabel(transcriptBtnLabel)
                .setURL(captured.url);
              if (transcriptEmoji) btn.setEmoji(transcriptEmoji);
              return btn;
            })(),
          ]
        : [];
    const htmlSource = captured || htmlOnly;
    const htmlAttachment = htmlSource
      ? { name: htmlSource.fileName, buffer: Buffer.from(htmlSource.html, 'utf8') }
      : undefined;

    const ticketCtx = {
      ticketId: ticket.ticketId,
      transcriptUrl: captured?.url,
    };

    const logChannelId = category?.logChannelId || panel?.logChannelId || guildDoc.defaultLogChannelId;
    if (logChannelId && htmlSource) {
      const logChannel =
        guild.channels.cache.get(logChannelId) ??
        (await guild.channels.fetch(logChannelId).catch(() => null));
      if (logChannel && logChannel.type === ChannelType.GuildText) {
        const logPayload = this.messageBuilder.build(
          locale,
          'transcriptLog',
          custom?.transcriptLog,
          {
            vars,
            buttons: transcriptButtons,
            attachment: htmlAttachment,
            ticketContext: ticketCtx,
          }
        );
        await logChannel.send(logPayload).catch(() => null);
      }
    }

    const dmEnabled = !custom || custom.closedDmEnabled !== false;
    if (dmEnabled && openerUser) {
      const dmPayload = this.messageBuilder.build(locale, 'closedDm', custom?.closedDm, {
        vars,
        buttons: transcriptButtons,
        attachment: htmlAttachment,
        ticketContext: ticketCtx,
      });
      await openerUser.send(dmPayload).catch(() => null);

      if (controls.enableRating) {
        const ratingContainer = new ContainerBuilder()
          .setAccentColor(0xf59e0b)
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `## ${this.localeService.t(locale, 'ticket.rating_title')}\n${this.localeService.t(locale, 'ticket.rating_body', { 'ticket.id': ticket.ticketId })}`
            )
          )
          .addActionRowComponents(
            new ActionRowBuilder<ButtonBuilder>().addComponents(
              ...[1, 2, 3, 4, 5].map((stars) =>
                new ButtonBuilder()
                  .setCustomId(`leon_ticket:rate:${ticket.ticketId}:${stars}`)
                  .setLabel(`${'★'.repeat(stars)} (${stars})`)
                  .setStyle(stars >= 4 ? ButtonStyle.Success : ButtonStyle.Secondary)
              )
            )
          );
        await openerUser
          .send({
            flags: MessageFlags.IsComponentsV2,
            components: [ratingContainer],
          })
          .catch(() => null);
      }
    }

    setTimeout(async () => {
      if (!channel) return;
      if (channel.isThread()) {
        await (channel as ThreadChannel).setArchived(true).catch(() => null);
      } else {
        await channel.delete('Leon ticket closed').catch(() => null);
      }
    }, 3000);

    const closingPayload = this.messageBuilder.build(locale, 'closing', custom?.closing, {
      vars,
      ticketContext: ticketCtx,
    });

    return { ok: true, payload: closingPayload };
  }

  async closeTicketByChannel(
    guild: Guild,
    channelId: string,
    actor: GuildMember,
    locale: SupportedLocale,
    reason?: string,
    explicitTicketId?: string
  ): Promise<{ ok: boolean; payload: BuiltDiscordMessage }> {
    const query = explicitTicketId
      ? { ticketId: explicitTicketId, guildId: guild.id, status: { $in: ['open', 'locked'] } }
      : { guildId: guild.id, channelId, status: { $in: ['open', 'locked'] } };
    const ticket = await TicketModel.findOne(query).lean();
    if (!ticket) {
      return {
        ok: false,
        payload: {
          content: this.localeService.t(locale, 'error.ticket_not_found'),
          flags: MessageFlags.Ephemeral,
        },
      };
    }

    const guildDoc = await this.guildService.ensure(guild.id, guild.ownerId, guild.name);
    const panel = await TicketPanelModel.findOne({ panelId: ticket.panelId }).lean();
    const category = panel?.categories.find((c) => c.key === ticket.categoryKey);
    const controls = this.resolveControls(guildDoc, panel, locale, category);

    if (controls.closeBehavior === 'soft' && ticket.status === 'open') {
      return this.softCloseTicket(guild, ticket.channelId, actor, locale, reason);
    }
    return this.deleteTicketByChannel(guild, ticket.channelId, actor, locale, reason);
  }

  async handleRatingClick(
    interaction: ButtonInteraction,
    ticketId: string,
    stars: number
  ): Promise<void> {
    const validStars = Math.max(1, Math.min(5, Math.round(stars)));
    const ticket = await TicketModel.findOne({ ticketId }).lean();
    const guildDoc = ticket ? await this.guildService.get(ticket.guildId) : null;
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      undefined,
      guildDoc ?? undefined
    );
    await TicketModel.updateOne({ ticketId }, { $set: { rating: validStars } }).catch(() => null);
    await interaction.reply({
      content: this.localeService.t(locale, 'ticket.rating_thanks', { stars: validStars }),
      flags: MessageFlags.Ephemeral,
    });
  }

  async handleTicketMessageSelectAction(
    interaction: StringSelectMenuInteraction,
    ticketId: string,
    action: string
  ): Promise<void> {
    if (!interaction.guild || !interaction.member) return;
    const guildDoc = await this.guildService.ensure(
      interaction.guild.id,
      interaction.guild.ownerId,
      interaction.guild.name
    );
    const locale = this.localeService.fromGuildAndUser(
      interaction.locale,
      interaction.guildLocale,
      guildDoc
    );
    const member = interaction.member as GuildMember;

    if (action === 'claim') {
      await this.claimTicket(interaction as unknown as ButtonInteraction, ticketId);
      return;
    }
    if (action === 'staff_panel') {
      await this.openStaffPanel(interaction as unknown as ButtonInteraction, ticketId);
      return;
    }
    if (action === 'transcript_local') {
      await this.handleStaffAction(interaction, 'html', ticketId);
      return;
    }
    if (action === 'reopen') {
      await this.reopenTicket(interaction as unknown as ButtonInteraction, ticketId);
      return;
    }
    if (action === 'delete_ticket' || action === 'close_instant') {
      const res = await this.deleteTicketByChannel(
        interaction.guild,
        interaction.channelId,
        member,
        locale
      );
      await interaction.reply(res.payload);
      return;
    }
    await this.handleCloseRequest(interaction as unknown as ButtonInteraction);
  }
}