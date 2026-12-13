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
  type MessageCreateOptions,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import mongoose from 'mongoose';
import type {
  ButtonStyleKind,
  TicketPanelDocument,
  V2ActionRowBlock,
  V2ChildBlock,
  V2SectionBlock,
} from '../types/domain.js';
import { EmojiHelper } from './EmojiHelper.js';

export class PanelPayloadBuilder {
  private readonly emojiHelper = new EmojiHelper();
  private readonly appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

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

  private mapButtonStyle(style: ButtonStyleKind): ButtonStyle {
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

  private sanitizeFileName(raw?: string): string {
    const clean = (raw || 'attachment.txt').trim().replace(/[^a-zA-Z0-9._-]+/g, '_');
    return clean || 'attachment.txt';
  }

  private async loadFileBuffer(sourceUrl: string): Promise<Buffer | null> {
    const trimmed = (sourceUrl || '').trim();
    if (!trimmed) return null;

    const mediaMatch = /^\/api\/media\/([a-zA-Z0-9_-]+)$/.exec(trimmed);
    if (mediaMatch) {
      const col = mongoose.connection.db?.collection<{ assetId: string; data?: string }>('media_assets');
      if (!col) return null;
      const doc = await col.findOne({ assetId: mediaMatch[1] });
      if (!doc?.data) return null;
      return Buffer.from(doc.data, 'base64');
    }

    const dataMatch = /^data:[^;]+;base64,([A-Za-z0-9+/=]+)$/.exec(trimmed);
    if (dataMatch) {
      const buf = Buffer.from(dataMatch[1], 'base64');
      return buf.byteLength <= 2 * 1024 * 1024 ? buf : null;
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      try {
        const res = await fetch(trimmed);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        return arr.byteLength <= 2 * 1024 * 1024 ? Buffer.from(arr) : null;
      } catch {
        return null;
      }
    }

    return null;
  }

  private parseHexColor(hex: string): number {
    const cleaned = hex.replace('#', '').trim();
    const parsed = Number.parseInt(cleaned, 16);
    return Number.isNaN(parsed) ? 0x5865f2 : parsed;
  }

  private buildButton(
    customId: string,
    labelRaw: string,
    styleKind: ButtonStyleKind,
    emojiRaw?: string,
    url?: string,
    disabled?: boolean
  ): ButtonBuilder {
    const emoji = this.emojiHelper.parse(emojiRaw);
    const label = (labelRaw || '').trim();
    const isLink = styleKind === 'link' && url && /^https?:\/\//i.test(url.trim());
    const builder = new ButtonBuilder()
      .setStyle(isLink ? ButtonStyle.Link : this.mapButtonStyle(styleKind))
      .setDisabled(Boolean(disabled));

    if (isLink) {
      builder.setURL(url!.trim());
    } else {
      builder.setCustomId(customId);
    }

    if (emoji) {
      builder.setEmoji(emoji);
      if (label) builder.setLabel(label.slice(0, 80));
    } else {
      builder.setLabel((label || 'Open Ticket').slice(0, 80));
    }

    return builder;
  }

  private buildActionRow(
    panelId: string,
    block: V2ActionRowBlock
  ): ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder> {
    if (block.triggerKind === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`leon_ticket:select:${panelId}:${block.id}`)
        .setPlaceholder((block.placeholder || 'Select a ticket category').slice(0, 150))
        .setDisabled(Boolean(block.disabled));

      const options = block.selectOptions.slice(0, 25).map((opt) => {
        const optionBuilder = new StringSelectMenuOptionBuilder()
          .setLabel(opt.label.slice(0, 100) || 'Support')
          .setValue(opt.categoryKey.slice(0, 100) || opt.id)
          .setDefault(Boolean(opt.isDefault));
        if (opt.description) {
          optionBuilder.setDescription(opt.description.slice(0, 100));
        }
        const emoji = this.emojiHelper.parse(opt.emoji);
        if (emoji) {
          optionBuilder.setEmoji(emoji);
        }
        return optionBuilder;
      });

      if (options.length === 0) {
        options.push(
          new StringSelectMenuOptionBuilder()
            .setLabel('General Support')
            .setValue('general')
        );
      }

      if (typeof block.minValues === 'number') {
        select.setMinValues(Math.max(1, Math.min(block.minValues, options.length)));
      }
      if (typeof block.maxValues === 'number') {
        const minV = typeof block.minValues === 'number' ? Math.max(1, Math.min(block.minValues, options.length)) : 1;
        select.setMaxValues(Math.max(minV, Math.min(block.maxValues, options.length)));
      }

      select.addOptions(options);
      return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
    }

    const row = new ActionRowBuilder<ButtonBuilder>();
    const buttons = block.buttons.slice(0, 5);
    for (const btn of buttons) {
      row.addComponents(
        this.buildButton(
          `leon_ticket:open:${panelId}:${btn.categoryKey}:${btn.id}`,
          btn.label,
          btn.style,
          btn.emoji,
          btn.url,
          btn.disabled
        )
      );
    }

    if (buttons.length === 0) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`leon_ticket:open:${panelId}:general:default`)
          .setLabel('Open Ticket')
          .setStyle(ButtonStyle.Primary)
      );
    }

    return row;
  }

  private buildSection(panelId: string, block: V2SectionBlock): SectionBuilder {
    const section = new SectionBuilder();
    const texts = (block.texts.length > 0 ? block.texts : ['Support Section']).slice(0, 3);

    for (const content of texts) {
      section.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(content.slice(0, 4000) || ' ')
      );
    }

    const thumbUrl = this.resolveMediaUrl(block.thumbnailUrl);
    if (block.accessoryType === 'thumbnail' && thumbUrl) {
      const thumb = new ThumbnailBuilder()
        .setURL(thumbUrl)
        .setSpoiler(Boolean(block.thumbnailSpoiler));
      if (block.thumbnailDescription) {
        thumb.setDescription(block.thumbnailDescription.slice(0, 1024));
      }
      section.setThumbnailAccessory(thumb);
    } else {
      const catKey = block.buttonCategoryKey || 'general';
      section.setButtonAccessory(
        this.buildButton(
          `leon_ticket:open:${panelId}:${catKey}:${block.id}`,
          block.buttonLabel || 'Open',
          block.buttonStyle || 'primary',
          block.buttonEmoji,
          block.buttonUrl,
          block.buttonDisabled
        )
      );
    }

    return section;
  }

  private buildMediaGallery(
    urls: string[],
    items?: Array<{ url: string; description?: string; spoiler?: boolean }>
  ): MediaGalleryBuilder | null {
    const source =
      Array.isArray(items) && items.length > 0
        ? items
        : urls.map((url) => ({ url, description: undefined, spoiler: false }));

    const resolved = source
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
      if (entry.description) {
        item.setDescription(entry.description.slice(0, 1024));
      }
      gallery.addItems(item);
    }
    return gallery;
  }

  private async appendChildToContainer(
    panelId: string,
    container: ContainerBuilder,
    child: V2ChildBlock,
    files: AttachmentBuilder[],
    attachedNames: Set<string>
  ): Promise<void> {
    if (child.kind === 'text') {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(child.content.slice(0, 4000) || ' ')
      );
    } else if (child.kind === 'separator') {
      container.addSeparatorComponents(
        new SeparatorBuilder()
          .setDivider(child.divider)
          .setSpacing(
            child.spacing === 'large' ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small
          )
      );
    } else if (child.kind === 'section') {
      container.addSectionComponents(this.buildSection(panelId, child));
    } else if (child.kind === 'media') {
      const gallery = this.buildMediaGallery(child.urls, child.items);
      if (gallery) container.addMediaGalleryComponents(gallery);
    } else if (child.kind === 'file') {
      const safeName = this.sanitizeFileName(child.fileName);
      if (!attachedNames.has(safeName)) {
        const buf = await this.loadFileBuffer(child.fileUrl);
        if (buf) {
          files.push(new AttachmentBuilder(buf, { name: safeName }));
          attachedNames.add(safeName);
        }
      }
      if (attachedNames.has(safeName)) {
        container.addFileComponents(
          new FileBuilder()
            .setURL(`attachment://${safeName}`)
            .setSpoiler(Boolean(child.spoiler))
        );
      }
    } else if (child.kind === 'action_row') {
      container.addActionRowComponents(this.buildActionRow(panelId, child));
    }
  }

  private buildLegacyTriggerRows(
    panel: TicketPanelDocument
  ): ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[] {
    if (Array.isArray(panel.legacyActionRows) && panel.legacyActionRows.length > 0) {
      return panel.legacyActionRows.slice(0, 5).map((row) => this.buildActionRow(panel.panelId, row));
    }

    if (panel.triggerKind === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`leon_ticket:select:${panel.panelId}:legacy`)
        .setPlaceholder((panel.contentSelectPlaceholder || 'Choose a category').slice(0, 150));
      const opts = panel.contentSelectOptions.slice(0, 25).map((opt) => {
        const builder = new StringSelectMenuOptionBuilder()
          .setLabel((opt.label || 'Support').slice(0, 100))
          .setValue((opt.categoryKey || opt.id).slice(0, 100))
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
      if (opts.length === 0) {
        opts.push(new StringSelectMenuOptionBuilder().setLabel('Support').setValue('general'));
      }
      select.addOptions(opts);
      return [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)];
    }

    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    const btns = panel.contentButtons.slice(0, 25);
    for (let i = 0; i < btns.length; i += 5) {
      const chunk = btns.slice(i, i + 5);
      const row = new ActionRowBuilder<ButtonBuilder>();
      for (const btn of chunk) {
        row.addComponents(
          this.buildButton(
            `leon_ticket:open:${panel.panelId}:${btn.categoryKey}:${btn.id}`,
            btn.label,
            btn.style,
            btn.emoji,
            btn.url,
            btn.disabled
          )
        );
      }
      rows.push(row);
    }

    if (rows.length === 0) {
      rows.push(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`leon_ticket:open:${panel.panelId}:general:default`)
            .setLabel('Open Ticket')
            .setStyle(ButtonStyle.Primary)
        )
      );
    }

    return rows;
  }

  async build(panel: TicketPanelDocument): Promise<MessageCreateOptions> {
    if (panel.renderMode === 'v2') {
      const components: Array<
        | ContainerBuilder
        | SectionBuilder
        | TextDisplayBuilder
        | SeparatorBuilder
        | MediaGalleryBuilder
        | FileBuilder
        | ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>
      > = [];
      const files: AttachmentBuilder[] = [];
      const attachedNames = new Set<string>();

      for (const block of panel.v2Blocks) {
        if (block.kind === 'container') {
          const container = new ContainerBuilder().setSpoiler(Boolean(block.spoiler));
          if (block.useAccentColor !== false) {
            container.setAccentColor(this.parseHexColor(block.accentColor));
          }
          for (const child of block.children) {
            await this.appendChildToContainer(
              panel.panelId,
              container,
              child,
              files,
              attachedNames
            );
          }
          components.push(container);
        } else if (block.kind === 'text') {
          components.push(new TextDisplayBuilder().setContent(block.content.slice(0, 4000) || ' '));
        } else if (block.kind === 'separator') {
          components.push(
            new SeparatorBuilder()
              .setDivider(block.divider)
              .setSpacing(
                block.spacing === 'large' ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small
              )
          );
        } else if (block.kind === 'section') {
          components.push(this.buildSection(panel.panelId, block));
        } else if (block.kind === 'media') {
          const gallery = this.buildMediaGallery(block.urls, block.items);
          if (gallery) components.push(gallery);
        } else if (block.kind === 'file') {
          const safeName = this.sanitizeFileName(block.fileName);
          if (!attachedNames.has(safeName)) {
            const buf = await this.loadFileBuffer(block.fileUrl);
            if (buf) {
              files.push(new AttachmentBuilder(buf, { name: safeName }));
              attachedNames.add(safeName);
            }
          }
          if (attachedNames.has(safeName)) {
            components.push(
              new FileBuilder()
                .setURL(`attachment://${safeName}`)
                .setSpoiler(Boolean(block.spoiler))
            );
          }
        } else if (block.kind === 'action_row') {
          components.push(this.buildActionRow(panel.panelId, block));
        }
      }

      if (components.length === 0) {
        components.push(
          new ContainerBuilder()
            .setAccentColor(0x5865f2)
            .addTextDisplayComponents(new TextDisplayBuilder().setContent('# Support Tickets'))
            .addActionRowComponents(
              new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder()
                  .setCustomId(`leon_ticket:open:${panel.panelId}:general:default`)
                  .setLabel('Open Ticket')
                  .setStyle(ButtonStyle.Primary)
              )
            )
        );
      }

      return {
        flags: MessageFlags.IsComponentsV2,
        components,
        ...(files.length > 0 ? { files } : {}),
      };
    }

    if (panel.renderMode === 'embed') {
      const embeds = panel.embeds.slice(0, 10).map((draft) => {
        const embed = new EmbedBuilder()
          .setColor(this.parseHexColor(draft.color))
          .setDescription((draft.description || 'Click below to open a ticket.').slice(0, 4096));
        if (draft.title) embed.setTitle(draft.title.slice(0, 256));
        if (draft.url && /^https?:\/\//i.test(draft.url)) embed.setURL(draft.url);
        if (draft.authorName) {
          const authorIcon = this.resolveMediaUrl(draft.authorIconUrl);
          embed.setAuthor({
            name: draft.authorName.slice(0, 256),
            ...(authorIcon ? { iconURL: authorIcon } : {}),
            ...(draft.authorUrl && /^https?:\/\//i.test(draft.authorUrl) ? { url: draft.authorUrl } : {}),
          });
        }
        if (draft.footer) {
          const footerIcon = this.resolveMediaUrl(draft.footerIconUrl);
          embed.setFooter({
            text: draft.footer.slice(0, 2048),
            ...(footerIcon ? { iconURL: footerIcon } : {}),
          });
        }
        const thumbUrl = this.resolveMediaUrl(draft.thumbnailUrl);
        if (thumbUrl) embed.setThumbnail(thumbUrl);
        const imgUrl = this.resolveMediaUrl(draft.imageUrl);
        if (imgUrl) embed.setImage(imgUrl);
        if (draft.timestamp) embed.setTimestamp();
        if (Array.isArray(draft.fields) && draft.fields.length > 0) {
          embed.addFields(
            draft.fields.slice(0, 25).map((f) => ({
              name: (f.name || '\u200b').slice(0, 256),
              value: (f.value || '\u200b').slice(0, 1024),
              inline: Boolean(f.inline),
            }))
          );
        }
        return embed;
      });

      if (embeds.length === 0) {
        embeds.push(
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle('Support Tickets')
            .setDescription('Select an option below to open a ticket.')
        );
      }

      return {
        embeds,
        components: this.buildLegacyTriggerRows(panel),
      };
    }

    if (panel.triggerKind === 'buttons' && panel.contentButtonPlacement === 'side') {
      const firstCategory = panel.contentButtons[0]?.categoryKey || 'general';
      const sideBtn = this.buildButton(
        `leon_ticket:open:${panel.panelId}:${firstCategory}:side`,
        panel.contentButtonLabel || 'Open Ticket',
        panel.contentButtonStyle,
        panel.contentButtonEmoji
      );
      const sideSection = new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent((panel.contentText || 'Need help?').slice(0, 4000))
        )
        .setButtonAccessory(sideBtn);

      return {
        flags: MessageFlags.IsComponentsV2,
        components: [sideSection],
      };
    }

    return {
      content: (panel.contentText || 'Need help? Open a ticket below.').slice(0, 2000),
      components: this.buildLegacyTriggerRows(panel),
    };
  }
}