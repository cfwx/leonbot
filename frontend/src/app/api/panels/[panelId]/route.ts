import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { EventLogger } from '@/lib/services/EventLogger';
import { MediaAssetService } from '@/lib/services/MediaAssetService';
import { PlanGuard } from '@/lib/services/PlanGuard';
import { TicketPanelDocument } from '@/lib/types/domain';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ panelId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { panelId } = await context.params;
  const body = (await request.json()) as Partial<TicketPanelDocument>;
  const db = new Database();
  const guard = new PlanGuard(db);
  const media = new MediaAssetService(db);
  const logger = new EventLogger(db);

  try {
    const panelsCol = await db.panels();
    const existing = await panelsCol.findOne({ panelId });
    if (!existing) {
      return NextResponse.json({ error: 'panel_not_found' }, { status: 404 });
    }

    const user = await (await db.users()).findOne({ discordId: session.discordId });
    if (!user) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
    }

    const cooldown = await guard.checkSaveCooldown(existing.guildId);
    if (!cooldown.ok) {
      return NextResponse.json(
        { error: 'cooldown', retryAfterSeconds: cooldown.retryAfterSeconds },
        { status: 429 }
      );
    }

    const now = new Date();
    const limits = await guard.getGuildLimits(existing.guildId);
    if (body.useCustomMessages && body.ticketMessages && !limits.allowCustomMessages) {
      return NextResponse.json(
        { error: 'Custom ticket messages require a Plus or Ultra plan on this server.' },
        { status: 403 }
      );
    }

    const merged: TicketPanelDocument = {
      ...existing,
      ...body,
      panelId: existing.panelId,
      guildId: existing.guildId,
      ownerDiscordId: existing.ownerDiscordId,
      updatedAt: now,
    };

    const valid = await guard.checkPanelUpdate(existing.guildId, merged);
    if (!valid.ok) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }

    const synced = await media.syncPanelMedia(merged);
    const { _id, ...toSave } = synced as TicketPanelDocument & { _id?: unknown };
    void _id;
    await panelsCol.updateOne({ panelId }, { $set: toSave });
    await (await db.guilds()).updateOne(
      { guildId: existing.guildId },
      { $set: { lastSavedAt: now, updatedAt: now } }
    );
    await logger.log(
      existing.guildId,
      'panel_updated',
      user.discordId,
      user.globalName || user.username,
      `Updated panel ${synced.name}`
    );

    const updated = await panelsCol.findOne({ panelId });
    return NextResponse.json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'database_unavailable';
    if (message.includes('2MB')) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ panelId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { panelId } = await context.params;
  const db = new Database();
  const media = new MediaAssetService(db);
  const logger = new EventLogger(db);

  try {
    const col = await db.panels();
    const existing = await col.findOne({ panelId });
    await col.deleteOne({ panelId });
    await media.deletePanelMedia(panelId);
    if (existing) {
      await logger.log(
        existing.guildId,
        'panel_deleted',
        session.discordId,
        session.username,
        `Deleted panel ${existing.name}`
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
