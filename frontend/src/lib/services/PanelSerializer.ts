import {
  ButtonStyleKind,
  TicketPanelDocument,
  V2ActionRowBlock,
  V2ChildBlock,
  V2SectionBlock,
} from '../types/domain';
import { EmojiHelper } from '../utils/EmojiHelper';

export interface PanelValidationReport {
  valid: boolean;
  errors: string[];
  stats: {
    componentCount: number;
    textChars: number;
    containerCount: number;
    embedCount: number;
    embedChars: number;
    buttonCount: number;
    selectOptionCount: number;
    topLevelCount: number;
  };
}

export class PanelSerializer {
  private readonly flagIsComponentsV2 = 1 << 15;
  private readonly emojiHelper = new EmojiHelper();
  private readonly appUrl = (
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');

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

  private buttonStyleCode(style: ButtonStyleKind): number {
    switch (style) {
      case 'secondary':
        return 2;
      case 'success':
        return 3;
      case 'danger':
        return 4;
      case 'link':
        return 5;
      default:
        return 1;
    }
  }

  private sanitizeFileName(raw?: string): string {
    const clean = (raw || 'attachment.txt').trim().replace(/[^a-zA-Z0-9._-]+/g, '_');
    return clean || 'attachment.txt';
  }

  private parseColor(hex: string): number {
    const parsed = Number.parseInt(hex.replace('#', '').trim(), 16);
    return Number.isNaN(parsed) ? 0x38bdf8 : parsed;
  }

  inspect(panel: TicketPanelDocument): PanelValidationReport {
    const errors: string[] = [];
    let componentCount = 0;
    let textChars = 0;
    let containerCount = 0;
    let embedChars = 0;
    let buttonCount = 0;
    let selectOptionCount = 0;
    const topLevelCount = panel.renderMode === 'v2' ? panel.v2Blocks.length : 0;

    if (panel.renderMode === 'v2') {
      const countChild = (child: V2ChildBlock) => {
        componentCount += 1;
        if (child.kind === 'text') {
          textChars += child.content.length;
        } else if (child.kind === 'section') {
          const texts = child.texts.slice(0, 3);
          componentCount += texts.length + 1;
          for (const t of texts) {
            textChars += t.length;
          }
          if (child.texts.length > 3) {
            errors.push('Section supports up to 3 text blocks.');
          }
          if (child.accessoryType === 'button') {
            buttonCount += 1;
          } else if (!child.thumbnailUrl) {
            errors.push('Thumbnail section requires a valid image URL.');
          }
        } else if (child.kind === 'media') {
          const itemCount =
            Array.isArray(child.items) && child.items.length > 0
              ? child.items.length
              : child.urls.length;
          componentCount += itemCount;
          if (itemCount > 10) {
            errors.push('Media Gallery supports up to 10 items.');
          }
        } else if (child.kind === 'file') {
          if (!child.fileName?.trim() || !child.fileUrl?.trim()) {
            errors.push('File component requires both file name and source.');
          }
        } else if (child.kind === 'action_row') {
          if (child.triggerKind === 'select') {
            componentCount += 1;
            selectOptionCount += child.selectOptions.length;
            if (child.selectOptions.length > 25) {
              errors.push('Select menu supports up to 25 options.');
            }
          } else {
            const count = child.buttons.length;
            componentCount += count;
            buttonCount += count;
            if (count > 5) {
              errors.push('ActionRow supports up to 5 buttons.');
            }
          }
        }
      };

      for (const block of panel.v2Blocks) {
        if (block.kind === 'container') {
          containerCount += 1;
          componentCount += 1;
          for (const child of block.children) {
            countChild(child);
          }
        } else {
          countChild(block);
        }
      }

      if (componentCount > 40) {
        errors.push(`Discord Components V2 limit exceeded (${componentCount}/40 components).`);
      }
      if (textChars > 4000) {
        errors.push(`Discord Components V2 text limit exceeded (${textChars}/4000 chars).`);
      }
    } else if (panel.renderMode === 'embed') {
      if (panel.embeds.length > 10) {
        errors.push('Discord supports up to 10 embeds per message.');
      }
      for (const emb of panel.embeds) {
        embedChars +=
          (emb.title || '').length +
          (emb.description || '').length +
          (emb.authorName || '').length +
          (emb.footer || '').length;
        if (Array.isArray(emb.fields)) {
          if (emb.fields.length > 25) {
            errors.push('Discord supports up to 25 fields per embed.');
          }
          for (const f of emb.fields) {
            embedChars += (f.name || '').length + (f.value || '').length;
          }
        }
      }
      if (embedChars > 6000) {
        errors.push(`Discord embed character limit exceeded (${embedChars}/6000 chars).`);
      }
      if (Array.isArray(panel.legacyActionRows) && panel.legacyActionRows.length > 0) {
        if (panel.legacyActionRows.length > 5) {
          errors.push('Discord supports up to 5 Action Rows per message.');
        }
        for (const row of panel.legacyActionRows) {
          if (row.triggerKind === 'select') {
            selectOptionCount += row.selectOptions.length;
            if (row.selectOptions.length > 25) {
              errors.push('Select menu supports up to 25 options.');
            }
          } else {
            buttonCount += row.buttons.length;
            if (row.buttons.length > 5) {
              errors.push('ActionRow supports up to 5 buttons.');
            }
          }
        }
      } else if (panel.triggerKind === 'buttons') {
        buttonCount = panel.contentButtons.length;
        if (buttonCount > 25) {
          errors.push('Discord supports up to 25 buttons across 5 rows.');
        }
      } else {
        selectOptionCount = panel.contentSelectOptions.length;
        if (selectOptionCount > 25) {
          errors.push('Select menu supports up to 25 options.');
        }
      }
    } else {
      if (panel.contentText.length > 2000) {
        errors.push('Plain content message limit is 2000 characters.');
      }
      if (panel.contentButtonPlacement === 'side' && panel.triggerKind === 'buttons') {
        buttonCount = 1;
      } else if (Array.isArray(panel.legacyActionRows) && panel.legacyActionRows.length > 0) {
        if (panel.legacyActionRows.length > 5) {
          errors.push('Discord supports up to 5 Action Rows per message.');
        }
        for (const row of panel.legacyActionRows) {
          if (row.triggerKind === 'select') {
            selectOptionCount += row.selectOptions.length;
          } else {
            buttonCount += row.buttons.length;
          }
        }
      } else if (panel.triggerKind === 'buttons') {
        buttonCount = panel.contentButtons.length;
      } else {
        selectOptionCount = panel.contentSelectOptions.length;
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      stats: {
        componentCount,
        textChars,
        containerCount,
        embedCount: panel.renderMode === 'embed' ? panel.embeds.length : 0,
        embedChars,
        buttonCount,
        selectOptionCount,
        topLevelCount,
      },
    };
  }

  private serializeSection(panelId: string, block: V2SectionBlock) {
    const texts = (block.texts.length > 0 ? block.texts : ['Support']).slice(0, 3).map((t) => ({
      type: 10,
      content: t.slice(0, 4000) || ' ',
    }));

    const resolvedThumb = this.resolveMediaUrl(block.thumbnailUrl);
    const accessory =
      block.accessoryType === 'thumbnail' && resolvedThumb
        ? {
            type: 11,
            media: { url: resolvedThumb },
            spoiler: Boolean(block.thumbnailSpoiler),
            description: block.thumbnailDescription || undefined,
          }
        : block.buttonStyle === 'link' && block.buttonUrl
          ? {
              type: 2,
              style: 5,
              label: (block.buttonLabel || 'Open').slice(0, 80),
              emoji: this.emojiHelper.parse(block.buttonEmoji) || undefined,
              url: block.buttonUrl,
              disabled: Boolean(block.buttonDisabled),
            }
          : {
              type: 2,
              style: this.buttonStyleCode(block.buttonStyle || 'primary'),
              label: (block.buttonLabel || 'Open').slice(0, 80),
              emoji: this.emojiHelper.parse(block.buttonEmoji) || undefined,
              custom_id: `leon_ticket:open:${panelId}:${block.buttonCategoryKey || 'general'}:${block.id}`,
              disabled: Boolean(block.buttonDisabled),
            };

    return {
      type: 9,
      components: texts,
      accessory,
    };
  }

  private serializeActionRow(panelId: string, block: V2ActionRowBlock) {
    if (block.triggerKind === 'select') {
      const options = (block.selectOptions.length > 0
        ? block.selectOptions
        : [{ id: 'default', categoryKey: 'general', label: 'General Support', description: 'Open ticket' }]
      )
        .slice(0, 25)
        .map((opt) => ({
          label: (opt.label || 'Support').slice(0, 100),
          value: (opt.categoryKey || opt.id).slice(0, 100),
          description: opt.description ? opt.description.slice(0, 100) : undefined,
          emoji: this.emojiHelper.parse(opt.emoji) || undefined,
          default: Boolean(opt.isDefault),
        }));

      const minVal =
        typeof block.minValues === 'number'
          ? Math.max(1, Math.min(block.minValues, options.length))
          : undefined;
      const maxVal =
        typeof block.maxValues === 'number'
          ? Math.max(minVal || 1, Math.min(block.maxValues, options.length))
          : undefined;

      return {
        type: 1,
        components: [
          {
            type: 3,
            custom_id: `leon_ticket:select:${panelId}:${block.id}`,
            placeholder: (block.placeholder || 'Select a category').slice(0, 150),
            disabled: Boolean(block.disabled),
            ...(minVal !== undefined ? { min_values: minVal } : {}),
            ...(maxVal !== undefined ? { max_values: maxVal } : {}),
            options,
          },
        ],
      };
    }

    const buttons = (block.buttons.length > 0
      ? block.buttons
      : [{ id: 'default', categoryKey: 'general', label: 'Open Ticket', style: 'primary' as const }]
    )
      .slice(0, 5)
      .map((btn) => {
        const parsed = this.emojiHelper.parse(btn.emoji);
        const trimmedLabel = (btn.label || '').trim();
        if (btn.style === 'link' && btn.url) {
          return {
            type: 2,
            style: 5,
            label: parsed ? (trimmedLabel ? trimmedLabel.slice(0, 80) : undefined) : (trimmedLabel || 'Open').slice(0, 80),
            emoji: parsed || undefined,
            url: btn.url,
            disabled: Boolean(btn.disabled),
          };
        }
        return {
          type: 2,
          style: this.buttonStyleCode(btn.style),
          label: parsed ? (trimmedLabel ? trimmedLabel.slice(0, 80) : undefined) : (trimmedLabel || 'Open Ticket').slice(0, 80),
          emoji: parsed || undefined,
          custom_id: `leon_ticket:open:${panelId}:${btn.categoryKey}:${btn.id}`,
          disabled: Boolean(btn.disabled),
        };
      });

    return {
      type: 1,
      components: buttons,
    };
  }

  private serializeChild(panelId: string, child: V2ChildBlock) {
    if (child.kind === 'text') {
      return { type: 10, content: child.content.slice(0, 4000) || ' ' };
    }
    if (child.kind === 'separator') {
      return { type: 14, divider: child.divider, spacing: child.spacing === 'large' ? 2 : 1 };
    }
    if (child.kind === 'section') {
      return this.serializeSection(panelId, child);
    }
    if (child.kind === 'media') {
      const rawItems =
        Array.isArray(child.items) && child.items.length > 0
          ? child.items
          : child.urls.map((url) => ({ url, description: undefined, spoiler: false }));
      return {
        type: 12,
        items: rawItems
          .map((item) => ({
            url: this.resolveMediaUrl(item.url),
            description: item.description,
            spoiler: item.spoiler,
          }))
          .filter((item): item is { url: string; description: string | undefined; spoiler: boolean | undefined } =>
            Boolean(item.url)
          )
          .slice(0, 10)
          .map((item) => ({
            media: { url: item.url },
            spoiler: Boolean(item.spoiler),
            description: item.description || undefined,
          })),
      };
    }
    if (child.kind === 'file') {
      const safeName = this.sanitizeFileName(child.fileName);
      return {
        type: 13,
        file: { url: `attachment://${safeName}` },
        spoiler: Boolean(child.spoiler),
      };
    }
    return this.serializeActionRow(panelId, child);
  }

  extractFileAttachments(panel: TicketPanelDocument): Array<{ name: string; sourceUrl: string }> {
    if (panel.renderMode !== 'v2') return [];
    const results: Array<{ name: string; sourceUrl: string }> = [];
    const seen = new Set<string>();
    const collectChild = (child: V2ChildBlock) => {
      if (child.kind === 'file' && child.fileUrl) {
        const name = this.sanitizeFileName(child.fileName);
        if (!seen.has(name)) {
          seen.add(name);
          results.push({ name, sourceUrl: child.fileUrl });
        }
      }
    };
    for (const block of panel.v2Blocks) {
      if (block.kind === 'container') {
        block.children.forEach(collectChild);
      } else {
        collectChild(block);
      }
    }
    return results;
  }

  private serializeLegacyRows(panel: TicketPanelDocument) {
    if (Array.isArray(panel.legacyActionRows) && panel.legacyActionRows.length > 0) {
      return panel.legacyActionRows
        .slice(0, 5)
        .map((row) => this.serializeActionRow(panel.panelId, row));
    }

    if (panel.triggerKind === 'select') {
      const options = (panel.contentSelectOptions.length > 0
        ? panel.contentSelectOptions
        : [{ id: 'default', categoryKey: 'general', label: 'General Support', description: 'Open ticket' }]
      )
        .slice(0, 25)
        .map((opt) => ({
          label: (opt.label || 'Support').slice(0, 100),
          value: (opt.categoryKey || opt.id).slice(0, 100),
          description: opt.description ? opt.description.slice(0, 100) : undefined,
          emoji: this.emojiHelper.parse(opt.emoji) || undefined,
        }));

      return [
        {
          type: 1,
          components: [
            {
              type: 3,
              custom_id: `leon_ticket:select:${panel.panelId}:legacy`,
              placeholder: (panel.contentSelectPlaceholder || 'Choose a category').slice(0, 150),
              options,
            },
          ],
        },
      ];
    }

    const buttons = (panel.contentButtons.length > 0
      ? panel.contentButtons
      : [{ id: 'default', categoryKey: 'general', label: 'Open Ticket', style: 'primary' as const }]
    ).slice(0, 25);

    const rows = [];
    for (let i = 0; i < buttons.length; i += 5) {
      rows.push({
        type: 1,
        components: buttons.slice(i, i + 5).map((btn) => ({
          type: 2,
          style: this.buttonStyleCode(btn.style),
          label: (btn.label || 'Open Ticket').slice(0, 80),
          emoji: this.emojiHelper.parse(btn.emoji) || undefined,
          custom_id: `leon_ticket:open:${panel.panelId}:${btn.categoryKey}:${btn.id}`,
        })),
      });
    }
    return rows;
  }

  toDiscordPayload(panel: TicketPanelDocument): Record<string, unknown> {
    if (panel.renderMode === 'v2') {
      const components = panel.v2Blocks.map((block) => {
        if (block.kind === 'container') {
          return {
            type: 17,
            ...(block.useAccentColor !== false
              ? { accent_color: this.parseColor(block.accentColor) }
              : {}),
            spoiler: Boolean(block.spoiler),
            components: block.children.map((child) => this.serializeChild(panel.panelId, child)),
          };
        }
        return this.serializeChild(panel.panelId, block);
      });

      return {
        flags: this.flagIsComponentsV2,
        components,
      };
    }

    if (panel.renderMode === 'embed') {
      const embeds = panel.embeds.slice(0, 10).map((emb) => {
        const thumbUrl = this.resolveMediaUrl(emb.thumbnailUrl);
        const imgUrl = this.resolveMediaUrl(emb.imageUrl);
        const authorIcon = this.resolveMediaUrl(emb.authorIconUrl);
        const footerIcon = this.resolveMediaUrl(emb.footerIconUrl);
        return {
          title: emb.title ? emb.title.slice(0, 256) : undefined,
          url: emb.url || undefined,
          description: (emb.description || 'Open a support ticket').slice(0, 4096),
          color: this.parseColor(emb.color),
          author: emb.authorName
            ? {
                name: emb.authorName.slice(0, 256),
                icon_url: authorIcon,
                url: emb.authorUrl || undefined,
              }
            : undefined,
          footer: emb.footer
            ? { text: emb.footer.slice(0, 2048), icon_url: footerIcon }
            : undefined,
          thumbnail: thumbUrl ? { url: thumbUrl } : undefined,
          image: imgUrl ? { url: imgUrl } : undefined,
          timestamp: emb.timestamp ? new Date().toISOString() : undefined,
          fields: Array.isArray(emb.fields)
            ? emb.fields.slice(0, 25).map((f) => ({
                name: f.name.slice(0, 256),
                value: f.value.slice(0, 1024),
                inline: Boolean(f.inline),
              }))
            : undefined,
        };
      });

      return {
        embeds,
        components: this.serializeLegacyRows(panel),
      };
    }

    if (panel.triggerKind === 'buttons' && panel.contentButtonPlacement === 'side') {
      const firstCategory = panel.contentButtons[0]?.categoryKey || 'general';
      return {
        flags: this.flagIsComponentsV2,
        components: [
          {
            type: 9,
            components: [
              {
                type: 10,
                content: (panel.contentText || 'Need help?').slice(0, 4000),
              },
            ],
            accessory: {
              type: 2,
              style: this.buttonStyleCode(panel.contentButtonStyle),
              label: (panel.contentButtonLabel || 'Open Ticket').slice(0, 80),
              emoji: this.emojiHelper.parse(panel.contentButtonEmoji) || undefined,
              custom_id: `leon_ticket:open:${panel.panelId}:${firstCategory}:side`,
            },
          },
        ],
      };
    }

    return {
      content: (panel.contentText || 'Need help? Open a ticket below.').slice(0, 2000),
      components: this.serializeLegacyRows(panel),
    };
  }
}
