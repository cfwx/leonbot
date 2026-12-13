import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { EventLogger } from '@/lib/services/EventLogger';
import { MediaAssetService } from '@/lib/services/MediaAssetService';
import { PlanGuard } from '@/lib/services/PlanGuard';
import { GuildDocument, TicketPanelDocument } from '@/lib/types/domain';

interface BatchSaveBody {
  settings?: Partial<GuildDocument>;
  panels?: TicketPanelDocument[];
  deletedPanelIds?: string[];
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ guildId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { guildId } = await context.params;
  const body = (await request.json()) as BatchSaveBody;
  const db = new Database();
  const guard = new PlanGuard(db);
  const media = new MediaAssetService(db);
  const logger = new EventLogger(db);

  try {
    const user = await (await db.users()).findOne({ discordId: session.discordId });
    if (!user) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
    }

    const cooldown = await guard.checkSaveCooldown(guildId);
    if (!cooldown.ok) {
      return NextResponse.json(
        { error: 'cooldown', retryAfterSeconds: cooldown.retryAfterSeconds },
        { status: 429 }
      );
    }

    const guildsCol = await db.guilds();
    const panelsCol = await db.panels();
    const existingGuild = await guildsCol.findOne({ guildId });
    const limits = await guard.getGuildLimits(guildId);
    const settingsPatch = body.settings ? { ...body.settings } : undefined;

    if (
      settingsPatch?.prefix !== undefined &&
      settingsPatch.prefix !== (existingGuild?.prefix || '!') &&
      !limits.allowCustomPrefix
    ) {
      return NextResponse.json(
        { error: 'Custom prefix requires a Plus or Ultra plan on this server.' },
        { status: 403 }
      );
    }

    if (settingsPatch?.ticketMessages !== undefined && !limits.allowCustomMessages) {
      const changed =
        JSON.stringify(settingsPatch.ticketMessages) !==
        JSON.stringify(existingGuild?.ticketMessages || {});
      if (changed) {
        return NextResponse.json(
          { error: 'Custom ticket messages require a Plus or Ultra plan on this server.' },
          { status: 403 }
        );
      }
    }

    const incomingPanels = Array.isArray(body.panels) ? body.panels : [];
    if (incomingPanels.length > limits.maxPanels) {
      return NextResponse.json(
        { error: `Plan allows up to ${limits.maxPanels} ticket panels.` },
        { status: 403 }
      );
    }

    for (const panel of incomingPanels) {
      if (panel.useCustomMessages && panel.ticketMessages && !limits.allowCustomMessages) {
        return NextResponse.json(
          { error: 'Custom ticket messages require a Plus or Ultra plan on this server.' },
          { status: 403 }
        );
      }
      const check = await guard.checkPanelUpdate(guildId, panel);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    const now = new Date();

    if (settingsPatch) {
      if (settingsPatch.ticketMessages) {
        settingsPatch.ticketMessages = (await media.syncTicketMessagesMap(
          guildId,
          settingsPatch.ticketMessages as Record<string, unknown>
        )) as GuildDocument['ticketMessages'];
      }

      const {
        prefix,
        commandMode,
        defaultLocale,
        autoLocale,
        defaultDeliveryMode,
        defaultCategoryId,
        defaultLogChannelId,
        staffRoleIds,
        staffUserIds,
        autoAddRoleIds,
        autoAddUserIds,
        excludeAutoAddUserIds,
        ticketMessages,
        ticketControls,
      } = settingsPatch;

      await guildsCol.updateOne(
        { guildId },
        {
          $set: {
            ...(prefix !== undefined ? { prefix } : {}),
            ...(commandMode !== undefined ? { commandMode } : {}),
            ...(defaultLocale !== undefined ? { defaultLocale } : {}),
            ...(autoLocale !== undefined ? { autoLocale } : {}),
            ...(defaultDeliveryMode !== undefined ? { defaultDeliveryMode } : {}),
            ...(defaultCategoryId !== undefined ? { defaultCategoryId } : {}),
            ...(defaultLogChannelId !== undefined ? { defaultLogChannelId } : {}),
            ...(staffRoleIds !== undefined ? { staffRoleIds } : {}),
            ...(staffUserIds !== undefined ? { staffUserIds } : {}),
            ...(autoAddRoleIds !== undefined ? { autoAddRoleIds } : {}),
            ...(autoAddUserIds !== undefined ? { autoAddUserIds } : {}),
            ...(excludeAutoAddUserIds !== undefined ? { excludeAutoAddUserIds } : {}),
            ...(ticketMessages !== undefined ? { ticketMessages } : {}),
            ...(ticketControls !== undefined ? { ticketControls } : {}),
            lastSavedAt: now,
            updatedAt: now,
          },
          $setOnInsert: {
            guildId,
            ownerId: session.discordId,
            name: settingsPatch.name || 'Server',
            planSlug: 'free',
          },
        },
        { upsert: true }
      );
    } else {
      await guildsCol.updateOne({ guildId }, { $set: { lastSavedAt: now, updatedAt: now } });
    }

    const deletedIds = Array.isArray(body.deletedPanelIds) ? body.deletedPanelIds : [];
    for (const delId of deletedIds) {
      await panelsCol.deleteOne({ panelId: delId, guildId });
      await media.deletePanelMedia(delId);
    }

    for (const rawPanel of incomingPanels) {
      const normalized: TicketPanelDocument = {
        ...rawPanel,
        panelId: rawPanel.panelId || crypto.randomUUID().slice(0, 8),
        guildId,
        ownerDiscordId: rawPanel.ownerDiscordId || user.discordId,
        createdAt: rawPanel.createdAt || now,
        updatedAt: now,
      };
      const synced = await media.syncPanelMedia(normalized);
      const { _id, ...toSave } = synced as TicketPanelDocument & { _id?: unknown };
      void _id;
      await panelsCol.updateOne(
        { panelId: synced.panelId, guildId },
        { $set: toSave },
        { upsert: true }
      );
    }

    await logger.log(
      guildId,
      'settings_updated',
      user.discordId,
      user.globalName || user.username,
      'Saved workspace changes'
    );

    const updatedGuild = await guildsCol.findOne({ guildId });
    const updatedPanels = await panelsCol.find({ guildId }).sort({ updatedAt: -1 }).toArray();

    return NextResponse.json({
      settings: updatedGuild,
      panels: updatedPanels,
      cooldownSeconds: limits.saveCooldownSeconds || 60,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'database_unavailable';
    if (message.includes('2MB')) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}