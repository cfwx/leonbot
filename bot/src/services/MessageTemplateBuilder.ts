import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  EmbedBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import type {
  ButtonStyleKind,
  MessageEmbedBlock,
  MessageV2ActionButton,
  MessageV2ActionRowBlock,
  MessageV2ChildBlock,
  SupportedLocale,
  TicketControlActionType,
  TicketMessageTemplate,
  TicketMessagesConfig,
} from '../types/domain.js';
import { EmojiHelper } from './EmojiHelper.js';
import { LocaleService } from './LocaleService.js';
import { TemplateEngine } from './TemplateEngine.js';

export type MessageEventKey = Exclude<keyof TicketMessagesConfig, 'closedDmEnabled'>;

export interface TicketRenderContext {
  ticketId?: string;
  jumpUrl?: string;
  transcriptUrl?: string;
}

export interface RenderTemplateOptions {
  vars: Record<string, string | number | undefined>;
  buttons?: Array<ButtonBuilder>;
  controlRows?: Array<ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>>;
  attachment?: { name: string; buffer: Buffer };
  ephemeral?: boolean;
  formAnswersMarkdown?: string;
  ticketContext?: TicketRenderContext;
}

export interface BuiltDiscordMessage {
  content?: string;
  embeds?: EmbedBuilder[];
  components?: Array<
    | ContainerBuilder
    | SectionBuilder
    | TextDisplayBuilder
    | SeparatorBuilder
    | MediaGalleryBuilder
    | FileBuilder
    | ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>
  >;
  files?: AttachmentBuilder[];
  flags?: number;
}

export class MessageTemplateBuilder {
  private readonly appUrl: string;
  private readonly emojiHelper = new EmojiHelper();

  constructor(
    private readonly localeService: LocaleService,
    private readonly templateEngine: TemplateEngine
  ) {
    this.appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  }

  private resolveMediaUrl(url?: string): string | undefined {
    if (!url) return undefined;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (url.startsWith('/')) {
      return `${this.appUrl}${url}`;
    }
    return undefined;
  }

  private sanitizeFileName(raw?: string): string {
    const clean = (raw || 'attachment.txt').trim().replace(/[^a-zA-Z0-9._-]+/g, '_');
    return clean || 'attachment.txt';
  }

  private parseColor(hex?: string): number {
    if (!hex) return 0x3080ff;
    const parsed = Number.parseInt(hex.replace('#', '').trim(), 16);
    return Number.isNaN(parsed) ? 0x3080ff : parsed;
  }

  private mapButtonStyle(style?: ButtonStyleKind): ButtonStyle {
    switch (style) {
      case 'secondary':
        return ButtonStyle.Secondary;
      case 'success':
        return ButtonStyle.Success;
      case 'danger':
        return ButtonStyle.Danger;
      case 'link':
        return ButtonStyle.Link;
      default:
        return ButtonStyle.Primary;
    }
  }

  private renderVars(
    text: string | undefined,
    vars: Record<string, string | number | undefined>
  ): string {
    return this.templateEngine.render(text || '', vars);
  }

  private actionToCustomId(action: TicketControlActionType, ticketId: string): string {
    switch (action) {
      case 'claim':
        return `leon_ticket:claim:${ticketId}`;
      case 'close_instant':
        return `leon_ticket:close_instant:${ticketId}`;
      case 'reopen':
        return `leon_ticket:reopen:${ticketId}`;
      case 'delete_ticket':
        return `leon_ticket:delete:${ticketId}`;
      case 'staff_panel':
        return `leon_ticket:staff_panel:${ticketId}`;
      case 'transcript_local':
        return `leon_ticket:staff_act:html:${ticketId}`;
      default:
        return `leon_ticket:close:${ticketId}`;
    }
  }

  private buildActionButton(
    action: TicketControlActionType,
    labelRaw: string,
    style: ButtonStyleKind,
    emojiRaw: string | undefined,
    ctx: TicketRenderContext,
    fallbackLabel: string,
    urlOverride?: string,
    disabled?: boolean
  ): ButtonBuilder {
    const ticketId = ctx.ticketId || 'unknown';
    const label = (labelRaw || '').trim();
    const emoji = this.emojiHelper.parse(emojiRaw);

    if (
      action === 'link_ticket' ||
      action === 'link_transcript' ||
      (style === 'link' && urlOverride)
    ) {
      const targetUrl =
        urlOverride && /^https?:\/\//i.test(urlOverride)
          ? urlOverride
          : action === 'link_transcript'
            ? ctx.transcriptUrl || ctx.jumpUrl || this.appUrl
            : ctx.jumpUrl || this.appUrl;
      const linkBtn = new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setURL(targetUrl)
        .setDisabled(Boolean(disabled));
      if (emoji) {
        linkBtn.setEmoji(emoji);
        if (label) linkBtn.setLabel(label.slice(0, 80));
      } else {
        linkBtn.setLabel((label || fallbackLabel).slice(0, 80));
      }
      return linkBtn;
    }

    const btn = new ButtonBuilder()
      .setCustomId(this.actionToCustomId(action, ticketId))
      .setStyle(this.mapButtonStyle(style))
      .setDisabled(Boolean(disabled));

    if (emoji) {
      btn.setEmoji(emoji);
      if (label) btn.setLabel(label.slice(0, 80));
    } else {
      btn.setLabel((label || fallbackLabel).slice(0, 80));
    }
    return btn;
  }

  private buildV2ActionRow(
    row: MessageV2ActionRowBlock,
    ctx: TicketRenderContext
  ): ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder> {
    const ticketId = ctx.ticketId || 'unknown';
    if (row.triggerKind === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`leon_ticket:msg_act:${ticketId}:${row.id}`)
        .setPlaceholder((row.placeholder || 'Select an action...').slice(0, 150))
        .setDisabled(Boolean(row.disabled));

      const opts = (row.selectOptions.length > 0
        ? row.selectOptions
        : [{ id: 's1', action: 'close' as const, label: 'Close Ticket' }]
      )
        .slice(0, 25)
        .map((opt) => {
          const builder = new StringSelectMenuOptionBuilder()
            .setLabel((opt.label || 'Action').slice(0, 100))
            .setValue(opt.action)
            .setDefault(Boolean(opt.isDefault));
          if (opt.description) {
            builder.setDescription(opt.description.slice(0, 100));
          }
          const emoji = this.emojiHelper.parse(opt.emoji);
          if (emoji) {
            builder.setEmoji(emoji);
          }
          return builder;
        });

      if (typeof row.minValues === 'number') {
        select.setMinValues(Math.max(1, Math.min(row.minValues, opts.length)));
      }
      if (typeof row.maxValues === 'number') {
        const minV = typeof row.minValues === 'number' ? Math.max(1, Math.min(row.minValues, opts.length)) : 1;
        select.setMaxValues(Math.max(minV, Math.min(row.maxValues, opts.length)));
      }

      select.addOptions(opts);
      return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
    }

    const btnRow = new ActionRowBuilder<ButtonBuilder>();
    const buttons: MessageV2ActionButton[] =
      row.buttons.length > 0
        ? row.buttons.slice(0, 5)
        : [{ id: 'b1', action: 'close', label: 'Close', style: 'danger' }];

    for (const b of buttons) {
      btnRow.addComponents(
        this.buildActionButton(
          b.action,
          b.label,
          b.style,
          b.emoji,
          ctx,
          'Action',
          b.url,
          b.disabled
        )
      );
    }
    return btnRow;
  }

  private buildEmbedFromDraft(
    emb: MessageEmbedBlock,
    vars: Record<string, string | number | undefined>
  ): EmbedBuilder {
    const eTitle = this.renderVars(emb.title, vars).trim();
    const eDesc = this.renderVars(emb.description, vars).trim();
    const eFooter = emb.footer ? this.renderVars(emb.footer, vars).trim() : '';
    const eAuthor = emb.authorName ? this.renderVars(emb.authorName, vars).trim() : '';
    const eThumb = this.resolveMediaUrl(emb.thumbnailUrl);
    const eImg = this.resolveMediaUrl(emb.imageUrl);
    const eAuthorIcon = this.resolveMediaUrl(emb.authorIconUrl);
    const eFooterIcon = this.resolveMediaUrl(emb.footerIconUrl);

    const builder = new EmbedBuilder()
      .setColor(this.parseColor(emb.color))
      .setDescription((eDesc || eTitle || 'Leon').slice(0, 4096));
    if (eTitle) builder.setTitle(eTitle.slice(0, 256));
    if (emb.url && /^https?:\/\//i.test(emb.url)) builder.setURL(emb.url);
    if (eAuthor) {
      builder.setAuthor({
        name: eAuthor.slice(0, 256),
        ...(eAuthorIcon ? { iconURL: eAuthorIcon } : {}),
        ...(emb.authorUrl && /^https?:\/\//i.test(emb.authorUrl) ? { url: emb.authorUrl } : {}),
      });
    }
    if (eFooter) {
      builder.setFooter({
        text: eFooter.slice(0, 2048),
        ...(eFooterIcon ? { iconURL: eFooterIcon } : {}),
      });
    }
    if (eThumb) builder.setThumbnail(eThumb);
    if (eImg) builder.setImage(eImg);
    if (emb.timestamp) builder.setTimestamp();
    if (Array.isArray(emb.fields) && emb.fields.length > 0) {
      builder.addFields(
        emb.fields.slice(0, 25).map((f) => ({
          name: (this.renderVars(f.name, vars).trim() || '\u200b').slice(0, 256),
          value: (this.renderVars(f.value, vars).trim() || '\u200b').slice(0, 1024),
          inline: Boolean(f.inline),
        }))
      );
    }
    return builder;
  }

  getDefaultTemplate(locale: SupportedLocale, key: MessageEventKey): TicketMessageTemplate {
    switch (key) {
      case 'openedReply':
        return {
          mode: 'v2',
          accentColor: '#10b981',
          title: this.localeService.t(locale, 'ticket.opened_title'),
          body: this.localeService.t(locale, 'ticket.opened_body'),
          buttonLabel: this.localeService.t(locale, 'button.go_to_ticket'),
        };
      case 'welcome':
        return {
          mode: 'v2',
          accentColor: '#3080ff',
          title: '{title}',
          body: this.localeService.t(locale, 'ticket.welcome_body'),
        };
      case 'claimed':
        return {
          mode: 'v2',
          accentColor: '#3080ff',
          title: this.localeService.t(locale, 'ticket.claimed_title'),
          body: this.localeService.t(locale, 'ticket.claimed_body'),
        };
      case 'closing':
        return {
          mode: 'v2',
          accentColor: '#f59e0b',
          title: this.localeService.t(locale, 'ticket.closing_title'),
          body: this.localeService.t(locale, 'ticket.closing_body'),
        };
      case 'closedDm':
        return {
          mode: 'v2',
          accentColor: '#3080ff',
          title: this.localeService.t(locale, 'ticket.closed_dm_title'),
          body: this.localeService.t(locale, 'ticket.closed_dm'),
          buttonLabel: this.localeService.t(locale, 'button.view_transcript'),
        };
      case 'limitReached':
        return {
          mode: 'v2',
          accentColor: '#ef4444',
          title: this.localeService.t(locale, 'ticket.limit_title'),
          body: this.localeService.t(locale, 'ticket.limit_body'),
        };
      case 'createFailed':
        return {
          mode: 'v2',
          accentColor: '#ef4444',
          title: this.localeService.t(locale, 'ticket.create_failed_title'),
          body: this.localeService.t(locale, 'error.ticket_create_failed'),
        };
      case 'transcriptLog':
        return {
          mode: 'v2',
          accentColor: '#3080ff',
          title: this.localeService.t(locale, 'ticket.transcript_title'),
          body: this.localeService.t(locale, 'ticket.transcript_log'),
          footer: this.localeService.t(locale, 'ticket.transcript_expires_24h'),
          buttonLabel: this.localeService.t(locale, 'button.view_transcript'),
        };
      case 'ticketClosed':
        return {
          mode: 'v2',
          accentColor: '#f59e0b',
          title: this.localeService.t(locale, 'ticket.closed_state_title'),
          body: this.localeService.t(locale, 'ticket.closed_state_body'),
        };
      case 'reopened':
        return {
          mode: 'v2',
          accentColor: '#10b981',
          title: this.localeService.t(locale, 'ticket.reopened_title'),
          body: this.localeService.t(locale, 'ticket.reopened_body'),
        };
      case 'staffNotify':
        return {
          mode: 'v2',
          accentColor: '#2563eb',
          title: this.localeService.t(locale, 'staff.notify_title'),
          body: this.localeService.t(locale, 'staff.notify_body'),
          buttonLabel: this.localeService.t(locale, 'button.go_to_ticket'),
        };
      case 'memberAdded':
        return {
          mode: 'v2',
          accentColor: '#10b981',
          title: this.localeService.t(locale, 'ticket.member_added_title'),
          body: this.localeService.t(locale, 'ticket.user_added'),
        };
      case 'memberRemoved':
        return {
          mode: 'v2',
          accentColor: '#ef4444',
          title: this.localeService.t(locale, 'ticket.member_removed_title'),
          body: this.localeService.t(locale, 'ticket.user_removed'),
        };
    }
  }

  resolveTemplate(
    locale: SupportedLocale,
    key: MessageEventKey,
    raw?: unknown
  ): TicketMessageTemplate {
    const fallback = this.getDefaultTemplate(locale, key);
    if (!raw) {
      return fallback;
    }
    if (typeof raw === 'string') {
      return {
        ...fallback,
        body: raw,
      };
    }
    if (typeof raw === 'object') {
      const partial = raw as Partial<TicketMessageTemplate>;
      return {
        mode: partial.mode || fallback.mode,
        accentColor: partial.accentColor || fallback.accentColor,
        title: partial.title ?? fallback.title,
        body: partial.body ?? fallback.body,
        footer: partial.footer ?? fallback.footer,
        thumbnailUrl: partial.thumbnailUrl ?? fallback.thumbnailUrl,
        imageUrl: partial.imageUrl ?? fallback.imageUrl,
        buttonLabel: partial.buttonLabel ?? fallback.buttonLabel,
        ...(Array.isArray(partial.v2Blocks) ? { v2Blocks: partial.v2Blocks } : {}),
        ...(Array.isArray(partial.embeds) ? { embeds: partial.embeds } : {}),
        ...(Array.isArray(partial.actionRows) ? { actionRows: partial.actionRows } : {}),
      };
    }
    return fallback;
  }

  private hasEmbeddedControls(tpl: TicketMessageTemplate): boolean {
    if (tpl.mode === 'v2' && Array.isArray(tpl.v2Blocks)) {
      for (const b of tpl.v2Blocks) {
        if (b.kind === 'action_row') return true;
        if (b.kind === 'section' && b.accessoryType === 'button') return true;
        if (b.kind === 'container') {
          if (
            b.children.some(
              (c) =>
                c.kind === 'action_row' ||
                (c.kind === 'section' && c.accessoryType === 'button')
            )
          ) {
            return true;
          }
        }
      }
    }
    if (tpl.mode !== 'v2' && Array.isArray(tpl.actionRows) && tpl.actionRows.length > 0) {
      return true;
    }
    return false;
  }

  private templateUsesFormVar(tpl: TicketMessageTemplate): boolean {
    const serialized = JSON.stringify(tpl);
    return serialized.includes('{form.answers}') || serialized.includes('{form.1}');
  }

  private buildV2Child(
    child: MessageV2ChildBlock,
    vars: Record<string, string | number | undefined>,
    ctx: TicketRenderContext,
    charBudget: { remaining: number },
    extraAttachments?: AttachmentBuilder[],
    attachedNames?: Set<string>
  ):
    | SectionBuilder
    | TextDisplayBuilder
    | SeparatorBuilder
    | MediaGalleryBuilder
    | FileBuilder
    | ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>
    | null {
    const takeText = (raw: string) => {
      const rendered = this.renderVars(raw, vars).slice(0, Math.min(4000, charBudget.remaining));
      charBudget.remaining = Math.max(0, charBudget.remaining - rendered.length);
      return rendered || ' ';
    };

    if (child.kind === 'text') {
      return new TextDisplayBuilder().setContent(takeText(child.content));
    }

    if (child.kind === 'separator') {
      return new SeparatorBuilder()
        .setDivider(Boolean(child.divider))
        .setSpacing(
          child.spacing === 'large' ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small
        );
    }

    if (child.kind === 'action_row') {
      return this.buildV2ActionRow(child, ctx);
    }

    if (child.kind === 'section') {
      const lines = child.texts.slice(0, 3).map((t) => takeText(t));
      const accType = child.accessoryType || (child.thumbnailUrl ? 'thumbnail' : 'none');

      if (accType === 'button') {
        const sec = new SectionBuilder();
        for (const l of lines.length > 0 ? lines : [' ']) {
          sec.addTextDisplayComponents(new TextDisplayBuilder().setContent(l));
        }
        sec.setButtonAccessory(
          this.buildActionButton(
            child.buttonAction || 'close',
            child.buttonLabel || 'Close',
            child.buttonStyle || 'danger',
            child.buttonEmoji,
            ctx,
            'Action',
            child.buttonUrl,
            child.buttonDisabled
          )
        );
        return sec;
      }

      const thumbUrl = accType !== 'none' ? this.resolveMediaUrl(child.thumbnailUrl) : undefined;
      if (thumbUrl) {
        const sec = new SectionBuilder();
        for (const l of lines.length > 0 ? lines : [' ']) {
          sec.addTextDisplayComponents(new TextDisplayBuilder().setContent(l));
        }
        const thumb = new ThumbnailBuilder()
          .setURL(thumbUrl)
          .setSpoiler(Boolean(child.thumbnailSpoiler));
        if (child.thumbnailDescription) {
          thumb.setDescription(child.thumbnailDescription.slice(0, 1024));
        }
        sec.setThumbnailAccessory(thumb);
        return sec;
      }
      return new TextDisplayBuilder().setContent(lines.join('\n') || ' ');
    }

    if (child.kind === 'media') {
      const rawItems =
        Array.isArray(child.items) && child.items.length > 0
          ? child.items
          : child.urls.map((url) => ({ url, description: undefined, spoiler: false }));
      const resolved = rawItems
        .map((entry) => ({
          url: this.resolveMediaUrl(entry.url),
          description: entry.description,
          spoiler: entry.spoiler,
        }))
        .filter((entry): entry is { url: string; description: string | undefined; spoiler: boolean | undefined } =>
          Boolean(entry.url)
        )
        .slice(0, 10);
      if (resolved.length === 0) return null;
      const gallery = new MediaGalleryBuilder();
      for (const entry of resolved) {
        const item = new MediaGalleryItemBuilder()
          .setURL(entry.url)
          .setSpoiler(Boolean(entry.spoiler));
        if (entry.description) item.setDescription(entry.description.slice(0, 1024));
        gallery.addItems(item);
      }
      return gallery;
    }

    if (child.kind === 'file') {
      const safeName = this.sanitizeFileName(child.fileName);
      const dataMatch = /^data:[^;]+;base64,([A-Za-z0-9+/=]+)$/.exec((child.fileUrl || '').trim());
      if (dataMatch && extraAttachments && attachedNames && !attachedNames.has(safeName)) {
        const buf = Buffer.from(dataMatch[1], 'base64');
        if (buf.byteLength <= 2 * 1024 * 1024) {
          extraAttachments.push(new AttachmentBuilder(buf, { name: safeName }));
          attachedNames.add(safeName);
        }
      }
      if (attachedNames && attachedNames.has(safeName)) {
        return new FileBuilder()
          .setURL(`attachment://${safeName}`)
          .setSpoiler(Boolean(child.spoiler));
      }
      return null;
    }

    return null;
  }

  build(
    locale: SupportedLocale,
    key: MessageEventKey,
    rawTemplate: unknown,
    options: RenderTemplateOptions
  ): BuiltDiscordMessage {
    const tpl = this.resolveTemplate(locale, key, rawTemplate);
    const ctx: TicketRenderContext = options.ticketContext || {};
    const title = this.renderVars(tpl.title, options.vars).trim();
    const body = this.renderVars(tpl.body, options.vars).trim();
    const footer = tpl.footer ? this.renderVars(tpl.footer, options.vars).trim() : '';
    const thumbUrl = this.resolveMediaUrl(tpl.thumbnailUrl);
    const imgUrl = this.resolveMediaUrl(tpl.imageUrl);
    const files = options.attachment
      ? [new AttachmentBuilder(options.attachment.buffer, { name: options.attachment.name })]
      : undefined;

    const appendFormBlock =
      Boolean(options.formAnswersMarkdown) && !this.templateUsesFormVar(tpl);

    const legacyRows: Array<ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>> | undefined =
      Array.isArray(tpl.actionRows) && tpl.actionRows.length > 0
        ? tpl.actionRows.slice(0, 5).map((r) => this.buildV2ActionRow(r, ctx))
        : options.controlRows && options.controlRows.length > 0
          ? options.controlRows.slice(0, 5)
          : options.buttons && options.buttons.length > 0
            ? [new ActionRowBuilder<ButtonBuilder>().addComponents(...options.buttons.slice(0, 5))]
            : undefined;

    if (tpl.mode === 'content') {
      const formSuffix = appendFormBlock ? `\n\n${options.formAnswersMarkdown}` : '';
      const text = [title ? `**${title}**` : '', `${body}${formSuffix}`, footer ? `-# ${footer}` : '']
        .filter(Boolean)
        .join('\n');
      return {
        content: text.slice(0, 2000) || 'Leon',
        components: legacyRows,
        files,
        flags: options.ephemeral ? MessageFlags.Ephemeral : undefined,
      };
    }

    if (tpl.mode === 'embed') {
      if (Array.isArray(tpl.embeds) && tpl.embeds.length > 0) {
        const embeds = tpl.embeds
          .slice(0, 10)
          .map((emb) => this.buildEmbedFromDraft(emb, options.vars));
        if (appendFormBlock && embeds[0]) {
          embeds[0].addFields({
            name: 'Form Responses',
            value: options.formAnswersMarkdown!.slice(0, 1024),
          });
        }
        return {
          embeds,
          components: legacyRows,
          files,
          flags: options.ephemeral ? MessageFlags.Ephemeral : undefined,
        };
      }

      const embed = new EmbedBuilder()
        .setColor(this.parseColor(tpl.accentColor))
        .setDescription((body || title || 'Leon').slice(0, 4096));
      if (title) embed.setTitle(title.slice(0, 256));
      if (footer) embed.setFooter({ text: footer.slice(0, 2048) });
      if (thumbUrl) embed.setThumbnail(thumbUrl);
      if (imgUrl) embed.setImage(imgUrl);
      if (appendFormBlock) {
        embed.addFields({
          name: 'Form Responses',
          value: options.formAnswersMarkdown!.slice(0, 1024),
        });
      }
      return {
        embeds: [embed],
        components: legacyRows,
        files,
        flags: options.ephemeral ? MessageFlags.Ephemeral : undefined,
      };
    }

    if (Array.isArray(tpl.v2Blocks) && tpl.v2Blocks.length > 0) {
      const charBudget = { remaining: 3900 };
      const topComponents: Array<
        | ContainerBuilder
        | SectionBuilder
        | TextDisplayBuilder
        | SeparatorBuilder
        | MediaGalleryBuilder
        | FileBuilder
        | ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>
      > = [];
      const extraFiles: AttachmentBuilder[] = files ? [...files] : [];
      const attachedNames = new Set<string>(options.attachment ? [options.attachment.name] : []);
      let lastContainer: ContainerBuilder | null = null;

      for (const block of tpl.v2Blocks) {
        if (block.kind === 'container') {
          const ctr = new ContainerBuilder().setSpoiler(Boolean(block.spoiler));
          if (block.useAccentColor !== false) {
            ctr.setAccentColor(this.parseColor(block.accentColor));
          }
          for (const child of block.children) {
            const built = this.buildV2Child(
              child,
              options.vars,
              ctx,
              charBudget,
              extraFiles,
              attachedNames
            );
            if (!built) continue;
            if (built instanceof SectionBuilder) ctr.addSectionComponents(built);
            else if (built instanceof TextDisplayBuilder) ctr.addTextDisplayComponents(built);
            else if (built instanceof SeparatorBuilder) ctr.addSeparatorComponents(built);
            else if (built instanceof MediaGalleryBuilder) ctr.addMediaGalleryComponents(built);
            else if (built instanceof FileBuilder) ctr.addFileComponents(built);
            else if (built instanceof ActionRowBuilder) ctr.addActionRowComponents(built);
          }
          topComponents.push(ctr);
          lastContainer = ctr;
        } else {
          const built = this.buildV2Child(
            block,
            options.vars,
            ctx,
            charBudget,
            extraFiles,
            attachedNames
          );
          if (built) topComponents.push(built);
        }
      }

      if (appendFormBlock && lastContainer) {
        lastContainer.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        lastContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(options.formAnswersMarkdown!.slice(0, 2000))
        );
      }

      if (options.attachment) {
        const fileComp = new FileBuilder().setURL(`attachment://${options.attachment.name}`);
        if (lastContainer) {
          lastContainer.addFileComponents(fileComp);
        } else {
          topComponents.push(fileComp);
        }
      }

      if (!this.hasEmbeddedControls(tpl)) {
        const fallbackRows =
          options.controlRows && options.controlRows.length > 0
            ? options.controlRows
            : options.buttons && options.buttons.length > 0
              ? [new ActionRowBuilder<ButtonBuilder>().addComponents(...options.buttons.slice(0, 5))]
              : [];
        for (const r of fallbackRows) {
          if (lastContainer) {
            lastContainer.addSeparatorComponents(
              new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            lastContainer.addActionRowComponents(r);
          } else {
            topComponents.push(r);
          }
        }
      }

      const flags = options.ephemeral
        ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        : MessageFlags.IsComponentsV2;

      return {
        flags,
        components: topComponents,
        files: extraFiles.length > 0 ? extraFiles : undefined,
      };
    }

    const container = new ContainerBuilder().setAccentColor(this.parseColor(tpl.accentColor));
    const headerLines = [title ? `## ${title}` : '', body].filter(Boolean).join('\n') || 'Leon';

    if (thumbUrl) {
      const section = new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(headerLines.slice(0, 4000)))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbUrl));
      container.addSectionComponents(section);
    } else {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(headerLines.slice(0, 4000))
      );
    }

    if (appendFormBlock) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(options.formAnswersMarkdown!.slice(0, 2000))
      );
    }

    if (imgUrl) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(imgUrl))
      );
    }

    if (footer) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# ${footer}`.slice(0, 4000))
      );
    }

    if (options.attachment) {
      container.addFileComponents(
        new FileBuilder().setURL(`attachment://${options.attachment.name}`)
      );
    }

    const fallbackRows =
      options.controlRows && options.controlRows.length > 0
        ? options.controlRows
        : options.buttons && options.buttons.length > 0
          ? [new ActionRowBuilder<ButtonBuilder>().addComponents(...options.buttons.slice(0, 5))]
          : [];

    if (fallbackRows.length > 0) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      for (const r of fallbackRows) {
        container.addActionRowComponents(r);
      }
    }

    const flags = options.ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2;

    return {
      flags,
      components: [container],
      files,
    };
  }

  buildAnnouncementWarning(
    locale: SupportedLocale,
    panelId: string,
    canEdit: boolean
  ): BuiltDiscordMessage {
    const container = new ContainerBuilder()
      .setAccentColor(0xf59e0b)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## ${this.localeService.t(locale, 'announce.title')}\n${this.localeService.t(locale, 'announce.body')}`
        )
      );

    if (canEdit) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`leon_ticket:switch_cat:${panelId}`)
            .setLabel(this.localeService.t(locale, 'button.switch_category'))
            .setStyle(ButtonStyle.Primary)
        )
      );
    }

    return {
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      components: [container],
    };
  }
}