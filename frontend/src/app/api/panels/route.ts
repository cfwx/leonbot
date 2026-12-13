import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { EventLogger } from '@/lib/services/EventLogger';
import { MediaAssetService } from '@/lib/services/MediaAssetService';
import { PlanGuard } from '@/lib/services/PlanGuard';
import { TicketPanelDocument } from '@/lib/types/domain';

export async function GET(request: NextRequest) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const guildId = request.nextUrl.searchParams.get('guildId');
  if (!guildId) {
    return NextResponse.json({ error: 'missing_guild_id' }, { status: 400 });
  }

  const db = new Database();
  try {
    const panels = await (await db.panels()).find({ guildId }).sort({ updatedAt: -1 }).toArray();
    return NextResponse.json(panels);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as Partial<TicketPanelDocument>;
  if (!body.guildId) {
    return NextResponse.json({ error: 'missing_guild_id' }, { status: 400 });
  }

  const db = new Database();
  const guard = new PlanGuard(db);
  const media = new MediaAssetService(db);
  const logger = new EventLogger(db);

  try {
    const user = await (await db.users()).findOne({ discordId: session.discordId });
    if (!user) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 });
    }

    const cooldown = await guard.checkSaveCooldown(body.guildId);
    if (!cooldown.ok) {
      return NextResponse.json(
        { error: 'cooldown', retryAfterSeconds: cooldown.retryAfterSeconds },
        { status: 429 }
      );
    }

    const canCreate = await guard.checkCanCreatePanel(body.guildId);
    if (!canCreate.ok) {
      return NextResponse.json({ error: canCreate.error }, { status: 403 });
    }

    const now = new Date();
    const panel: TicketPanelDocument = {
      panelId: body.panelId || crypto.randomUUID().slice(0, 8),
      guildId: body.guildId,
      ownerDiscordId: user.discordId,
      name: body.name || 'Support Panel',
      channelId: body.channelId,
      renderMode: body.renderMode || 'v2',
      triggerKind: body.triggerKind || 'buttons',
      contentText: body.contentText || 'Need assistance? Open a ticket.',
      contentButtonPlacement: body.contentButtonPlacement || 'below',
      contentButtonLabel: body.contentButtonLabel || 'Open Ticket',
      contentButtonEmoji: body.contentButtonEmoji,
      contentButtonStyle: body.contentButtonStyle || 'primary',
      contentButtons: body.contentButtons || [
        { id: 'btn_1', categoryKey: 'general', label: 'Open Ticket', style: 'primary' },
      ],
      contentSelectPlaceholder: body.contentSelectPlaceholder || 'Choose a category',
      contentSelectOptions: body.contentSelectOptions || [
        { id: 'opt_1', categoryKey: 'general', label: 'General Support', description: 'Ask anything' },
      ],
      embeds: body.embeds || [
        {
          id: 'emb_1',
          title: 'Support Desk',
          description: 'Select an option below to open a ticket.',
          color: '#5865f2',
        },
      ],
      v2Blocks: body.v2Blocks || [
        {
          id: 'ctr_1',
          kind: 'container',
          accentColor: '#5865f2',
          spoiler: false,
          children: [
            {
              id: 'txt_1',
              kind: 'text',
              content: '# Support Center\nOpen a private ticket with our staff team.',
            },
            { id: 'sep_1', kind: 'separator', divider: true, spacing: 'small' },
            {
              id: 'row_1',
              kind: 'action_row',
              triggerKind: 'buttons',
              buttons: [{ id: 'btn_1', categoryKey: 'general', label: 'Open Ticket', style: 'primary' }],
              selectOptions: [],
            },
          ],
        },
      ],
      deliveryMode: body.deliveryMode || 'thread',
      categoryId: body.categoryId,
      parentChannelId: body.parentChannelId,
      logChannelId: body.logChannelId,
      staffRoleIds: body.staffRoleIds || [],
      staffUserIds: body.staffUserIds || [],
      autoAddRoleIds: body.autoAddRoleIds || [],
      autoAddUserIds: body.autoAddUserIds || [],
      excludeAutoAddUserIds: body.excludeAutoAddUserIds || [],
      categories: body.categories || [
        {
          key: 'general',
          label: 'General Support',
          description: 'General assistance',
          welcomeTitle: 'Support Ticket',
          welcomeMessage: 'Please explain your request and a staff member will reply soon.',
        },
      ],
      useCustomControls: Boolean(body.useCustomControls),
      ticketControls: body.ticketControls,
      useCustomMessages: Boolean(body.useCustomMessages),
      ticketMessages: body.ticketMessages,
      createdAt: now,
      updatedAt: now,
    };

    const valid = await guard.checkPanelUpdate(body.guildId, panel);
    if (!valid.ok) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }

    const syncedPanel = await media.syncPanelMedia(panel);
    await (await db.panels()).insertOne(syncedPanel);
    await (await db.guilds()).updateOne(
      { guildId: body.guildId },
      { $set: { lastSavedAt: now, updatedAt: now } }
    );
    await logger.log(
      syncedPanel.guildId,
      'panel_created',
      user.discordId,
      user.globalName || user.username,
      `Created panel ${syncedPanel.name}`
    );

    return NextResponse.json(syncedPanel, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'database_unavailable';
    if (message.includes('2MB')) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
