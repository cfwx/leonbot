import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { DiscordRestClient } from '@/lib/services/DiscordRestClient';
import { EventLogger } from '@/lib/services/EventLogger';
import { MediaAssetService } from '@/lib/services/MediaAssetService';
import { PanelSerializer } from '@/lib/services/PanelSerializer';
import { PlanGuard } from '@/lib/services/PlanGuard';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ panelId: string }> }
) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { panelId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { channelId?: string };
  const db = new Database();
  const discord = new DiscordRestClient();
  const serializer = new PanelSerializer();
  const guard = new PlanGuard(db);
  const logger = new EventLogger(db);

  try {
    const panelsCol = await db.panels();
    const panel = await panelsCol.findOne({ panelId });
    if (!panel) {
      return NextResponse.json({ error: 'panel_not_found' }, { status: 404 });
    }

    const user = await (await db.users()).findOne({ discordId: session.discordId });
    if (!user) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
    }

    const valid = await guard.checkPanelUpdate(panel.guildId, panel);
    if (!valid.ok) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }

    const targetChannelId = body.channelId || panel.channelId;
    if (!targetChannelId) {
      return NextResponse.json({ error: 'missing_channel_id' }, { status: 400 });
    }

    const payload = serializer.toDiscordPayload(panel);
    const mediaService = new MediaAssetService(db);
    const fileSpecs = serializer.extractFileAttachments(panel);
    const files: Array<{ name: string; buffer: Buffer; mime: string }> = [];
    for (const spec of fileSpecs) {
      const loaded = await mediaService.loadAsset(spec.sourceUrl);
      if (loaded) {
        files.push({ name: spec.name, buffer: loaded.buffer, mime: loaded.mime });
      }
    }

    let messageId = panel.messageId;

    if (messageId && targetChannelId === panel.channelId) {
      try {
        const edited = await discord.editMessage(targetChannelId, messageId, payload, files);
        messageId = edited.id;
      } catch {
        const sent = await discord.sendMessage(targetChannelId, payload, files);
        messageId = sent.id;
      }
    } else {
      const sent = await discord.sendMessage(targetChannelId, payload, files);
      messageId = sent.id;
    }

    await panelsCol.updateOne(
      { panelId },
      {
        $set: {
          channelId: targetChannelId,
          messageId,
          updatedAt: new Date(),
        },
      }
    );
    await logger.log(
      panel.guildId,
      'panel_deployed',
      user.discordId,
      user.globalName || user.username,
      `Deployed panel ${panel.name}`
    );

    return NextResponse.json({ ok: true, channelId: targetChannelId, messageId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'deploy_failed' },
      { status: 500 }
    );
  }
}
