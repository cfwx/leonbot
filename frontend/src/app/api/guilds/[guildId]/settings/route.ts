import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { EventLogger } from '@/lib/services/EventLogger';
import { MediaAssetService } from '@/lib/services/MediaAssetService';
import { PlanGuard } from '@/lib/services/PlanGuard';
import { GuildDocument } from '@/lib/types/domain';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ guildId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { guildId } = await context.params;
  const db = new Database();

  try {
    const col = await db.guilds();
    let doc = await col.findOne({ guildId });
    if (!doc) {
      const created: GuildDocument = {
        guildId,
        ownerId: session.discordId,
        name: 'Server',
        prefix: '!',
        commandMode: 'both',
        defaultLocale: 'en',
        autoLocale: true,
        defaultDeliveryMode: 'thread',
        planSlug: 'free',
        staffRoleIds: [],
        staffUserIds: [],
        autoAddRoleIds: [],
        autoAddUserIds: [],
        excludeAutoAddUserIds: [],
        updatedAt: new Date(),
      };
      await col.insertOne(created);
      doc = await col.findOne({ guildId });
    }
    return NextResponse.json(doc);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ guildId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { guildId } = await context.params;
  const body = (await request.json()) as Partial<GuildDocument>;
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

    const col = await db.guilds();
    const existing = await col.findOne({ guildId });
    const limits = await guard.getGuildLimits(guildId);

    if (
      body.prefix !== undefined &&
      body.prefix !== (existing?.prefix || '!') &&
      !limits.allowCustomPrefix
    ) {
      return NextResponse.json(
        { error: 'Custom prefix requires a Plus or Ultra plan on this server.' },
        { status: 403 }
      );
    }

    if (body.ticketMessages !== undefined && !limits.allowCustomMessages) {
      return NextResponse.json(
        { error: 'Custom ticket messages require a Plus or Ultra plan on this server.' },
        { status: 403 }
      );
    }

    if (body.ticketMessages) {
      body.ticketMessages = (await media.syncTicketMessagesMap(
        guildId,
        body.ticketMessages as Record<string, unknown>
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
    } = body;

    const now = new Date();
    await col.updateOne(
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
          name: body.name || 'Server',
          planSlug: 'free',
        },
      },
      { upsert: true }
    );

    if (prefix !== undefined && prefix !== (existing?.prefix || '!')) {
      await logger.log(
        guildId,
        'prefix_changed',
        user.discordId,
        user.globalName || user.username,
        `Prefix changed to ${prefix}`
      );
    } else {
      await logger.log(
        guildId,
        'settings_updated',
        user.discordId,
        user.globalName || user.username,
        'Updated server settings'
      );
    }

    const updated = await col.findOne({ guildId });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
