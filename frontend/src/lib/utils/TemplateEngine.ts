import {
  MessageEmbedBlock,
  MessageV2ActionRowBlock,
  MessageV2ChildBlock,
  MessageV2TopBlock,
  TicketMessageTemplate,
  TicketMessagesConfig,
} from '../types/domain';

export type MessageEventKey = Exclude<keyof TicketMessagesConfig, 'closedDmEnabled'>;

export const TICKET_PLACEHOLDERS = [
  '{user}',
  '{user.id}',
  '{user.username}',
  '{user.name}',
  '{channel}',
  '{category}',
  '{ticket.id}',
  '{server}',
  '{staff}',
  '{max}',
  '{transcript.url}',
  '{form.answers}',
  '{reason}',
  '{rating}',
] as const;

export const DEFAULT_TICKET_MESSAGES: TicketMessagesConfig = {
  openedReply: {
    mode: 'v2',
    accentColor: '#10b981',
    title: 'Ticket Created · #{ticket.id}',
    body: 'Your private ticket is ready in {channel} ({category}).\nClick the button below to open the conversation.',
    buttonLabel: 'Go to Ticket',
  },
  welcome: {
    mode: 'v2',
    accentColor: '#3080ff',
    title: '{category} · #{ticket.id}',
    body: 'Hello {user} ({user.id}), welcome to support in **{server}**.\nA staff member will assist you shortly.',
  },
  claimed: {
    mode: 'v2',
    accentColor: '#3080ff',
    title: 'Ticket Claimed · #{ticket.id}',
    body: '{staff} has taken ownership of this ticket and is assisting {user}.',
  },
  closing: {
    mode: 'v2',
    accentColor: '#f59e0b',
    title: 'Closing Ticket · #{ticket.id}',
    body: 'Closing this ticket in 3 seconds and archiving the transcript.',
  },
  closedDmEnabled: true,
  closedDm: {
    mode: 'v2',
    accentColor: '#3080ff',
    title: 'Ticket Closed · #{ticket.id}',
    body: 'Hi {user.name}, your ticket #{ticket.id} in **{server}** was closed by {staff}.\nOpen the online transcript or download the attached HTML file.',
    buttonLabel: 'View Transcript',
  },
  limitReached: {
    mode: 'v2',
    accentColor: '#ef4444',
    title: 'Ticket Limit Reached',
    body: 'You already have **{max}** open ticket(s) in **{server}**.\nClose an existing ticket before opening another.',
  },
  createFailed: {
    mode: 'v2',
    accentColor: '#ef4444',
    title: 'Could Not Open Ticket',
    body: 'Failed to create ticket #{ticket.id} in **{server}**. Check channel permissions and try again.',
  },
  transcriptLog: {
    mode: 'v2',
    accentColor: '#3080ff',
    title: 'Ticket Transcript · #{ticket.id}',
    body: 'Transcript for #{ticket.id} opened by {user} ({user.id}) and closed by {staff}.',
    footer: 'Stored safely with Leon',
    buttonLabel: 'View Transcript',
  },
  ticketClosed: {
    mode: 'v2',
    accentColor: '#f59e0b',
    title: 'Ticket Locked · #{ticket.id}',
    body: 'This ticket was closed by {staff}.\nStaff can reopen this conversation, download a local transcript, or permanently delete the channel.',
  },
  reopened: {
    mode: 'v2',
    accentColor: '#10b981',
    title: 'Ticket Reopened · #{ticket.id}',
    body: 'This ticket was reopened by {staff} for {user}.',
  },
  staffNotify: {
    mode: 'v2',
    accentColor: '#2563eb',
    title: 'Staff Notification · #{ticket.id}',
    body: '{staff} is waiting for your reply in ticket {channel} ({server}).',
    buttonLabel: 'Go to Ticket',
  },
  memberAdded: {
    mode: 'v2',
    accentColor: '#10b981',
    title: 'Member Added · #{ticket.id}',
    body: 'Added {user} to this ticket.',
  },
  memberRemoved: {
    mode: 'v2',
    accentColor: '#ef4444',
    title: 'Member Removed · #{ticket.id}',
    body: 'Removed {user} from this ticket.',
  },
};

function normalizeItem(
  raw: unknown,
  fallback: TicketMessageTemplate
): TicketMessageTemplate {
  if (!raw) return { ...fallback };
  if (typeof raw === 'string') return { ...fallback, body: raw };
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
  return { ...fallback };
}

export function normalizeTicketMessages(
  raw?: Partial<TicketMessagesConfig> | Record<string, unknown>
): TicketMessagesConfig {
  const source = (raw || {}) as Record<string, unknown>;
  return {
    openedReply: normalizeItem(source.openedReply, DEFAULT_TICKET_MESSAGES.openedReply),
    welcome: normalizeItem(source.welcome || source.welcomeBody, DEFAULT_TICKET_MESSAGES.welcome),
    claimed: normalizeItem(source.claimed || source.claimedNotice, DEFAULT_TICKET_MESSAGES.claimed),
    closing: normalizeItem(source.closing || source.closedNotice, DEFAULT_TICKET_MESSAGES.closing),
    closedDmEnabled:
      typeof source.closedDmEnabled === 'boolean'
        ? source.closedDmEnabled
        : DEFAULT_TICKET_MESSAGES.closedDmEnabled,
    closedDm: normalizeItem(source.closedDm, DEFAULT_TICKET_MESSAGES.closedDm),
    limitReached: normalizeItem(source.limitReached, DEFAULT_TICKET_MESSAGES.limitReached),
    createFailed: normalizeItem(source.createFailed, DEFAULT_TICKET_MESSAGES.createFailed),
    transcriptLog: normalizeItem(source.transcriptLog, DEFAULT_TICKET_MESSAGES.transcriptLog),
    ticketClosed: normalizeItem(source.ticketClosed, DEFAULT_TICKET_MESSAGES.ticketClosed!),
    reopened: normalizeItem(source.reopened, DEFAULT_TICKET_MESSAGES.reopened!),
    staffNotify: normalizeItem(source.staffNotify, DEFAULT_TICKET_MESSAGES.staffNotify!),
    memberAdded: normalizeItem(source.memberAdded, DEFAULT_TICKET_MESSAGES.memberAdded!),
    memberRemoved: normalizeItem(source.memberRemoved, DEFAULT_TICKET_MESSAGES.memberRemoved!),
  };
}

export interface DiscordTemplateReport {
  valid: boolean;
  errors: string[];
  componentCount: number;
  textChars: number;
  embedCount: number;
  contentChars: number;
  rowCount: number;
}

export class TemplateEngine {
  static ensureV2Blocks(
    tpl: TicketMessageTemplate,
    eventKey?: MessageEventKey
  ): MessageV2TopBlock[] {
    if (tpl.v2Blocks && tpl.v2Blocks.length > 0) {
      return tpl.v2Blocks;
    }
    const children: MessageV2ChildBlock[] = [];
    const lines = [tpl.title ? `## ${tpl.title}` : '', tpl.body || ''].filter(Boolean);
    if (tpl.thumbnailUrl) {
      children.push({
        id: 'm_sec_1',
        kind: 'section',
        texts: lines.slice(0, 3),
        accessoryType: 'thumbnail',
        thumbnailUrl: tpl.thumbnailUrl,
      });
    } else {
      children.push({
        id: 'm_txt_1',
        kind: 'text',
        content: lines.join('\n') || 'Leon',
      });
    }
    if (tpl.imageUrl) {
      children.push({
        id: 'm_med_1',
        kind: 'media',
        urls: [tpl.imageUrl],
      });
    }
    if (tpl.footer) {
      children.push({ id: 'm_sep_1', kind: 'separator', divider: true, spacing: 'small' });
      children.push({ id: 'm_ftr_1', kind: 'text', content: `-# ${tpl.footer}` });
    }
    if (eventKey === 'welcome') {
      children.push({ id: 'm_sep_ctrl', kind: 'separator', divider: true, spacing: 'small' });
      children.push({
        id: 'm_row_ctrl',
        kind: 'action_row',
        triggerKind: 'buttons',
        placeholder: 'Select ticket action',
        buttons: [
          { id: 'ctrl_claim', action: 'claim', label: 'Claim Ticket', style: 'secondary' },
          { id: 'ctrl_close', action: 'close', label: 'Close Ticket', style: 'danger' },
          { id: 'ctrl_staff', action: 'staff_panel', label: 'Staff Panel', style: 'primary' },
        ],
        selectOptions: [
          { id: 'opt_claim', action: 'claim', label: 'Claim Ticket', description: 'Assign to staff' },
          { id: 'opt_close', action: 'close', label: 'Close Ticket', description: 'Close or lock ticket' },
          { id: 'opt_staff', action: 'staff_panel', label: 'Staff Panel', description: 'Manage ticket members' },
        ],
      });
    } else if (eventKey === 'ticketClosed') {
      children.push({ id: 'm_sep_lock', kind: 'separator', divider: true, spacing: 'small' });
      children.push({
        id: 'm_row_lock',
        kind: 'action_row',
        triggerKind: 'buttons',
        placeholder: 'Select locked ticket action',
        buttons: [
          { id: 'ctrl_reopen', action: 'reopen', label: 'Reopen Ticket', style: 'success' },
          { id: 'ctrl_del', action: 'delete_ticket', label: 'Delete Ticket', style: 'danger' },
          { id: 'ctrl_html', action: 'transcript_local', label: 'Download .html', style: 'secondary' },
        ],
        selectOptions: [
          { id: 'opt_reopen', action: 'reopen', label: 'Reopen Ticket' },
          { id: 'opt_del', action: 'delete_ticket', label: 'Delete Ticket' },
          { id: 'opt_html', action: 'transcript_local', label: 'Download .html' },
        ],
      });
    }
    return [
      {
        id: 'm_ctr_1',
        kind: 'container',
        accentColor: tpl.accentColor || '#2563eb',
        spoiler: false,
        children,
      },
    ];
  }

  static ensureEmbeds(tpl: TicketMessageTemplate): MessageEmbedBlock[] {
    if (tpl.embeds && tpl.embeds.length > 0) {
      return tpl.embeds;
    }
    return [
      {
        id: 'm_emb_1',
        title: tpl.title || '',
        description: tpl.body || '',
        color: tpl.accentColor || '#2563eb',
        footer: tpl.footer || '',
        thumbnailUrl: tpl.thumbnailUrl || '',
        imageUrl: tpl.imageUrl || '',
        fields: [],
      },
    ];
  }

  static ensureActionRows(tpl: TicketMessageTemplate): MessageV2ActionRowBlock[] {
    return Array.isArray(tpl.actionRows) ? tpl.actionRows : [];
  }

  static inspectTemplateLimits(tpl: TicketMessageTemplate): DiscordTemplateReport {
    const errors: string[] = [];
    if (tpl.mode === 'v2') {
      const blocks = TemplateEngine.ensureV2Blocks(tpl);
      let componentCount = 0;
      let textChars = 0;
      const countChild = (ch: MessageV2ChildBlock) => {
        componentCount += 1;
        if (ch.kind === 'text') {
          textChars += ch.content.length;
        } else if (ch.kind === 'section') {
          const texts = ch.texts.slice(0, 3);
          const hasAcc =
            ch.accessoryType === 'button' ||
            (ch.accessoryType !== 'none' && Boolean(ch.thumbnailUrl));
          componentCount += texts.length + (hasAcc ? 1 : 0);
          for (const item of texts) textChars += item.length;
          if (ch.texts.length > 3) errors.push('Discord section max 3 text lines');
        } else if (ch.kind === 'media') {
          const itemCount =
            Array.isArray(ch.items) && ch.items.length > 0 ? ch.items.length : ch.urls.length;
          componentCount += itemCount;
          if (itemCount > 10) errors.push('Discord media gallery max 10 items');
        } else if (ch.kind === 'file') {
          if (!ch.fileName?.trim() || !ch.fileUrl?.trim()) {
            errors.push('File component requires file name and source');
          }
        } else if (ch.kind === 'action_row') {
          if (ch.triggerKind === 'select') {
            componentCount += 1;
            if (ch.selectOptions.length > 25) errors.push('Select menu max 25 options');
          } else {
            componentCount += ch.buttons.length;
            if (ch.buttons.length > 5) errors.push('Action Row max 5 buttons');
          }
        }
      };
      for (const b of blocks) {
        if (b.kind === 'container') {
          componentCount += 1;
          for (const ch of b.children) countChild(ch);
        } else {
          countChild(b);
        }
      }
      if (componentCount > 40) errors.push(`Discord V2 components limit (${componentCount}/40)`);
      if (textChars > 4000) errors.push(`Discord V2 text limit (${textChars}/4000)`);
      return {
        valid: errors.length === 0,
        errors,
        componentCount,
        textChars,
        embedCount: 0,
        contentChars: 0,
        rowCount: 0,
      };
    }

    const actionRows = TemplateEngine.ensureActionRows(tpl);
    if (actionRows.length > 5) {
      errors.push(`Discord Action Rows limit (${actionRows.length}/5)`);
    }
    for (const row of actionRows) {
      if (row.triggerKind === 'buttons' && row.buttons.length > 5) {
        errors.push('Action Row max 5 buttons');
      }
      if (row.triggerKind === 'select' && row.selectOptions.length > 25) {
        errors.push('Select menu max 25 options');
      }
    }

    if (tpl.mode === 'embed') {
      const embeds = TemplateEngine.ensureEmbeds(tpl);
      let totalChars = 0;
      if (embeds.length > 10) {
        errors.push(`Discord embeds limit (${embeds.length}/10)`);
      }
      for (const emb of embeds) {
        totalChars +=
          (emb.title?.length || 0) +
          (emb.description?.length || 0) +
          (emb.footer?.length || 0) +
          (emb.authorName?.length || 0);
        if ((emb.title?.length || 0) > 256) errors.push('Embed title max 256 chars');
        if ((emb.description?.length || 0) > 4096) errors.push('Embed description max 4096 chars');
        if ((emb.footer?.length || 0) > 2048) errors.push('Embed footer max 2048 chars');
        if ((emb.authorName?.length || 0) > 256) errors.push('Embed author max 256 chars');
        const fields = emb.fields || [];
        if (fields.length > 25) errors.push('Discord embed max 25 fields');
        for (const f of fields) {
          totalChars += f.name.length + f.value.length;
          if (f.name.length > 256) errors.push('Field name max 256 chars');
          if (f.value.length > 1024) errors.push('Field value max 1024 chars');
        }
      }
      if (totalChars > 6000) errors.push(`Discord embed total chars (${totalChars}/6000)`);
      return {
        valid: errors.length === 0,
        errors,
        componentCount: 0,
        textChars: totalChars,
        embedCount: embeds.length,
        contentChars: 0,
        rowCount: actionRows.length,
      };
    }

    const contentChars = [tpl.title ? `**${tpl.title}**` : '', tpl.body, tpl.footer ? `-# ${tpl.footer}` : '']
      .filter(Boolean)
      .join('\n').length;
    if (contentChars > 2000) errors.push(`Discord message content limit (${contentChars}/2000)`);
    return {
      valid: errors.length === 0,
      errors,
      componentCount: 0,
      textChars: 0,
      embedCount: 0,
      contentChars,
      rowCount: actionRows.length,
    };
  }

  renderSample(template: string, serverName = 'Leon Server'): string {
    const sampleVars: Record<string, string> = {
      '{user}': '@hell',
      '{user.id}': '123456789012345678',
      '{user.username}': 'hell',
      '{user.tag}': 'hell',
      '{user.name}': 'hell',
      '{channel}': '#ticket-hell-a1b2',
      '{channel.name}': 'ticket-hell-a1b2',
      '{category}': 'General Support',
      '{ticket.id}': 'a1b2c3d4',
      '{server}': serverName,
      '{server.id}': '987654321098765432',
      '{staff}': '@LeonStaff',
      '{staff.username}': 'leonstaff',
      '{max}': '1',
      '{transcript.url}': 'https://leonbot.app/transcript/a1b2c3d4',
      '{form.answers}': 'Priority: Urgent\nTopic: Billing',
      '{reason}': 'Resolved with customer',
      '{rating}': '5/5 stars',
    };
    let out = template;
    for (const [token, sample] of Object.entries(sampleVars)) {
      out = out.replaceAll(token, sample);
    }
    return out;
  }
}