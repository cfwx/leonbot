import crypto from 'node:crypto';
import { Database } from '../db/Database';
import {
  MessageV2ChildBlock,
  TicketMessageTemplate,
  TicketPanelDocument,
  V2ChildBlock,
} from '../types/domain';

const DATA_URI_PATTERN = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;
const FILE_DATA_URI_PATTERN =
  /^data:((?:image\/(?:png|jpeg|webp|gif))|(?:text\/(?:plain|markdown|html|csv))|(?:application\/(?:json|pdf|zip|octet-stream)));base64,([A-Za-z0-9+/=]+)$/;
const MEDIA_URL_PATTERN = /^\/api\/media\/([a-zA-Z0-9_-]+)$/;
const MAX_MEDIA_BYTES = 2 * 1024 * 1024;
const MESSAGE_KEYS = [
  'openedReply',
  'welcome',
  'claimed',
  'closing',
  'closedDm',
  'limitReached',
  'createFailed',
  'transcriptLog',
] as const;

export class MediaAssetService {
  constructor(private readonly db: Database) {}

  private async persistIfDataUrl(
    value: string | undefined,
    guildId: string,
    panelId: string,
    referencedIds: Set<string>,
    pattern: RegExp = DATA_URI_PATTERN
  ): Promise<string | undefined> {
    if (!value) {
      return value;
    }

    const mediaMatch = MEDIA_URL_PATTERN.exec(value.trim());
    if (mediaMatch) {
      referencedIds.add(mediaMatch[1]);
      return value.trim();
    }

    const dataMatch = pattern.exec(value.trim());
    if (!dataMatch) {
      return value;
    }

    const mime = dataMatch[1];
    const rawBase64 = dataMatch[2];
    const byteLength = Buffer.byteLength(rawBase64, 'base64');
    if (byteLength > MAX_MEDIA_BYTES) {
      throw new Error('Asset exceeds 2MB size limit');
    }

    const assetId = crypto.randomBytes(10).toString('hex');
    const col = await this.db.mediaAssets();
    await col.insertOne({
      assetId,
      guildId,
      panelId,
      mime,
      data: rawBase64,
      createdAt: new Date(),
    });

    referencedIds.add(assetId);
    return `/api/media/${assetId}`;
  }

  async loadAsset(sourceUrl: string): Promise<{ buffer: Buffer; mime: string } | null> {
    const trimmed = (sourceUrl || '').trim();
    if (!trimmed) return null;

    const mediaMatch = MEDIA_URL_PATTERN.exec(trimmed);
    if (mediaMatch) {
      const col = await this.db.mediaAssets();
      const doc = await col.findOne({ assetId: mediaMatch[1] });
      if (!doc?.data || !doc?.mime) return null;
      return {
        buffer: Buffer.from(doc.data, 'base64'),
        mime: doc.mime,
      };
    }

    const dataMatch = FILE_DATA_URI_PATTERN.exec(trimmed);
    if (dataMatch) {
      const buf = Buffer.from(dataMatch[2], 'base64');
      if (buf.byteLength > MAX_MEDIA_BYTES) return null;
      return {
        buffer: buf,
        mime: dataMatch[1],
      };
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      try {
        const res = await fetch(trimmed);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        if (arr.byteLength > MAX_MEDIA_BYTES) return null;
        return {
          buffer: Buffer.from(arr),
          mime: res.headers.get('content-type') || 'application/octet-stream',
        };
      } catch {
        return null;
      }
    }

    return null;
  }

  private async syncChildBlock(
    child: V2ChildBlock,
    guildId: string,
    panelId: string,
    referencedIds: Set<string>
  ): Promise<V2ChildBlock> {
    if (child.kind === 'section' && child.thumbnailUrl) {
      return {
        ...child,
        thumbnailUrl: await this.persistIfDataUrl(
          child.thumbnailUrl,
          guildId,
          panelId,
          referencedIds
        ),
      };
    }
    if (child.kind === 'media') {
      const nextUrls: string[] = [];
      for (const url of child.urls) {
        const persisted = await this.persistIfDataUrl(url, guildId, panelId, referencedIds);
        if (persisted) {
          nextUrls.push(persisted);
        }
      }
      const nextItems = Array.isArray(child.items)
        ? (
            await Promise.all(
              child.items.map(async (item) => ({
                ...item,
                url: (await this.persistIfDataUrl(item.url, guildId, panelId, referencedIds)) || '',
              }))
            )
          ).filter((it) => Boolean(it.url))
        : undefined;
      return {
        ...child,
        urls: nextUrls,
        ...(nextItems ? { items: nextItems } : {}),
      };
    }
    if (child.kind === 'file' && child.fileUrl) {
      return {
        ...child,
        fileUrl:
          (await this.persistIfDataUrl(
            child.fileUrl,
            guildId,
            panelId,
            referencedIds,
            FILE_DATA_URI_PATTERN
          )) || child.fileUrl,
      };
    }
    return child;
  }

  private async syncMessageV2Child(
    child: MessageV2ChildBlock,
    guildId: string,
    scopeId: string,
    referencedIds: Set<string>
  ): Promise<MessageV2ChildBlock> {
    if (child.kind === 'section' && child.thumbnailUrl) {
      return {
        ...child,
        thumbnailUrl: await this.persistIfDataUrl(
          child.thumbnailUrl,
          guildId,
          scopeId,
          referencedIds
        ),
      };
    }
    if (child.kind === 'media') {
      const nextUrls: string[] = [];
      for (const url of child.urls) {
        const persisted = await this.persistIfDataUrl(url, guildId, scopeId, referencedIds);
        if (persisted) {
          nextUrls.push(persisted);
        }
      }
      const nextItems = Array.isArray(child.items)
        ? (
            await Promise.all(
              child.items.map(async (item) => ({
                ...item,
                url: (await this.persistIfDataUrl(item.url, guildId, scopeId, referencedIds)) || '',
              }))
            )
          ).filter((it) => Boolean(it.url))
        : undefined;
      return {
        ...child,
        urls: nextUrls,
        ...(nextItems ? { items: nextItems } : {}),
      };
    }
    if (child.kind === 'file' && child.fileUrl) {
      return {
        ...child,
        fileUrl:
          (await this.persistIfDataUrl(
            child.fileUrl,
            guildId,
            scopeId,
            referencedIds,
            FILE_DATA_URI_PATTERN
          )) || child.fileUrl,
      };
    }
    return child;
  }

  async syncTemplateEntry(
    entry: TicketMessageTemplate,
    guildId: string,
    scopeId: string,
    referencedIds: Set<string>
  ): Promise<TicketMessageTemplate> {
    const next: TicketMessageTemplate = { ...entry };
    if (next.thumbnailUrl) {
      next.thumbnailUrl = await this.persistIfDataUrl(
        next.thumbnailUrl,
        guildId,
        scopeId,
        referencedIds
      );
    }
    if (next.imageUrl) {
      next.imageUrl = await this.persistIfDataUrl(
        next.imageUrl,
        guildId,
        scopeId,
        referencedIds
      );
    }
    if (Array.isArray(next.embeds)) {
      const syncedEmbeds = [];
      for (const emb of next.embeds) {
        syncedEmbeds.push({
          ...emb,
          ...(emb.thumbnailUrl
            ? {
                thumbnailUrl: await this.persistIfDataUrl(
                  emb.thumbnailUrl,
                  guildId,
                  scopeId,
                  referencedIds
                ),
              }
            : {}),
          ...(emb.imageUrl
            ? {
                imageUrl: await this.persistIfDataUrl(
                  emb.imageUrl,
                  guildId,
                  scopeId,
                  referencedIds
                ),
              }
            : {}),
          ...(emb.authorIconUrl
            ? {
                authorIconUrl: await this.persistIfDataUrl(
                  emb.authorIconUrl,
                  guildId,
                  scopeId,
                  referencedIds
                ),
              }
            : {}),
          ...(emb.footerIconUrl
            ? {
                footerIconUrl: await this.persistIfDataUrl(
                  emb.footerIconUrl,
                  guildId,
                  scopeId,
                  referencedIds
                ),
              }
            : {}),
        });
      }
      next.embeds = syncedEmbeds;
    }
    if (Array.isArray(next.v2Blocks)) {
      const syncedV2 = [];
      for (const block of next.v2Blocks) {
        if (block.kind === 'container') {
          const children: MessageV2ChildBlock[] = [];
          for (const ch of block.children) {
            children.push(
              await this.syncMessageV2Child(ch, guildId, scopeId, referencedIds)
            );
          }
          syncedV2.push({ ...block, children });
        } else {
          syncedV2.push(
            await this.syncMessageV2Child(block, guildId, scopeId, referencedIds)
          );
        }
      }
      next.v2Blocks = syncedV2;
    }
    return next;
  }

  async syncPanelMedia(panel: TicketPanelDocument): Promise<TicketPanelDocument> {
    const clone = JSON.parse(JSON.stringify(panel)) as TicketPanelDocument;
    const referencedIds = new Set<string>();

    for (const emb of clone.embeds) {
      if (emb.thumbnailUrl) {
        emb.thumbnailUrl = await this.persistIfDataUrl(
          emb.thumbnailUrl,
          clone.guildId,
          clone.panelId,
          referencedIds
        );
      }
      if (emb.imageUrl) {
        emb.imageUrl = await this.persistIfDataUrl(
          emb.imageUrl,
          clone.guildId,
          clone.panelId,
          referencedIds
        );
      }
      if (emb.authorIconUrl) {
        emb.authorIconUrl = await this.persistIfDataUrl(
          emb.authorIconUrl,
          clone.guildId,
          clone.panelId,
          referencedIds
        );
      }
      if (emb.footerIconUrl) {
        emb.footerIconUrl = await this.persistIfDataUrl(
          emb.footerIconUrl,
          clone.guildId,
          clone.panelId,
          referencedIds
        );
      }
    }

    for (let i = 0; i < clone.v2Blocks.length; i += 1) {
      const block = clone.v2Blocks[i];
      if (block.kind === 'container') {
        const nextChildren: V2ChildBlock[] = [];
        for (const child of block.children) {
          nextChildren.push(
            await this.syncChildBlock(child, clone.guildId, clone.panelId, referencedIds)
          );
        }
        clone.v2Blocks[i] = { ...block, children: nextChildren };
      } else {
        clone.v2Blocks[i] = await this.syncChildBlock(
          block,
          clone.guildId,
          clone.panelId,
          referencedIds
        );
      }
    }

    const col = await this.db.mediaAssets();
    if (clone.ticketMessages) {
      const msgMap = clone.ticketMessages as Record<string, unknown>;
      for (const key of MESSAGE_KEYS) {
        const entry = msgMap[key] as TicketMessageTemplate | undefined;
        if (entry && typeof entry === 'object') {
          msgMap[key] = await this.syncTemplateEntry(
            entry,
            clone.guildId,
            clone.panelId,
            referencedIds
          );
        }
      }
    }
    if (Array.isArray(clone.categories)) {
      for (const cat of clone.categories) {
        if (cat.welcomeTemplate && typeof cat.welcomeTemplate === 'object') {
          cat.welcomeTemplate = await this.syncTemplateEntry(
            cat.welcomeTemplate,
            clone.guildId,
            clone.panelId,
            referencedIds
          );
        }
        if (cat.ticketMessages && typeof cat.ticketMessages === 'object') {
          const catMap = cat.ticketMessages as Record<string, unknown>;
          for (const key of MESSAGE_KEYS) {
            const entry = catMap[key] as TicketMessageTemplate | undefined;
            if (entry && typeof entry === 'object') {
              catMap[key] = await this.syncTemplateEntry(
                entry,
                clone.guildId,
                clone.panelId,
                referencedIds
              );
            }
          }
        }
      }
    }

    const keepIds = Array.from(referencedIds);
    await col.deleteMany({
      panelId: clone.panelId,
      ...(keepIds.length > 0 ? { assetId: { $nin: keepIds } } : {}),
    });

    return clone;
  }

  async syncTicketMessagesMap(
    guildId: string,
    rawMap: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const msgCopy = JSON.parse(JSON.stringify(rawMap)) as Record<string, unknown>;
    const referencedIds = new Set<string>();
    const scopeId = `msg_${guildId}`;

    for (const key of MESSAGE_KEYS) {
      const entry = msgCopy[key] as TicketMessageTemplate | undefined;
      if (entry && typeof entry === 'object') {
        msgCopy[key] = await this.syncTemplateEntry(entry, guildId, scopeId, referencedIds);
      }
    }

    const keepIds = Array.from(referencedIds);
    await (await this.db.mediaAssets()).deleteMany({
      panelId: scopeId,
      ...(keepIds.length > 0 ? { assetId: { $nin: keepIds } } : {}),
    });

    return msgCopy;
  }

  async deletePanelMedia(panelId: string): Promise<void> {
    const col = await this.db.mediaAssets();
    await col.deleteMany({ panelId });
  }
}