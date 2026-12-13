import type { TranscriptAttachment, TranscriptDocument } from '../types/domain.js';

export class TranscriptHtmlBuilder {
  private escape(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  private formatAttachment(att: string | TranscriptAttachment): TranscriptAttachment {
    if (typeof att === 'string') {
      const clean = att.split('?')[0];
      const name = clean.split('/').pop() || 'attachment';
      const isImg = /\.(png|jpe?g|gif|webp)$/i.test(name);
      return {
        name,
        url: att,
        contentType: isImg ? 'image/png' : undefined,
      };
    }
    return att;
  }

  build(doc: TranscriptDocument): string {
    const participants = doc.participants || [];
    const participantsHtml = participants
      .map(
        (p) => `
      <div class="participant">
        <img src="${this.escape(p.avatarUrl || 'https://cdn.discordapp.com/embed/avatars/0.png')}" alt="" />
        <div class="p-info">
          <div class="p-name">${this.escape(p.displayName)} ${p.isBot ? '<span class="bot-tag">APP</span>' : ''}</div>
          <div class="p-meta">@${this.escape(p.username)} · ${this.escape(p.id)}</div>
        </div>
        <span class="p-count">${p.messageCount}</span>
      </div>`
      )
      .join('');

    const messagesHtml = doc.messages
      .map((m) => {
        const ts = new Date(m.createdAt).toLocaleString();
        const attHtml = (m.attachments || [])
          .map((raw) => {
            const att = this.formatAttachment(raw);
            const isImg =
              att.contentType?.startsWith('image/') ||
              /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
            if (isImg) {
              return `<a class="att-img-wrap" href="${this.escape(att.url)}" target="_blank" rel="noreferrer"><img class="att-img" src="${this.escape(att.url)}" alt="${this.escape(att.name)}" /></a>`;
            }
            return `<a class="att-file" href="${this.escape(att.url)}" target="_blank" rel="noreferrer">${this.escape(att.name)}</a>`;
          })
          .join('');

        return `
      <div class="msg">
        <img class="avatar" src="${this.escape(m.authorAvatar || 'https://cdn.discordapp.com/embed/avatars/0.png')}" alt="" />
        <div class="msg-body">
          <div class="msg-head">
            <span class="author">${this.escape(m.authorName)}</span>
            ${m.isBot ? '<span class="bot-tag">APP</span>' : ''}
            <span class="ts">${this.escape(ts)}</span>
          </div>
          ${m.content ? `<div class="content">${this.escape(m.content)}</div>` : ''}
          ${attHtml ? `<div class="attachments">${attHtml}</div>` : ''}
        </div>
      </div>`;
      })
      .join('');

    const created = new Date(doc.createdAt).toLocaleString();
    const retention =
      doc.retentionHours === 0
        ? 'Permanent'
        : doc.retentionHours >= 720
          ? '30 days'
          : '24 hours';

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Transcript #${this.escape(doc.ticketId)} — ${this.escape(doc.guildName)}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #1e1f22; color: #dbdee1; font-family: Inter, system-ui, -apple-system, sans-serif; line-height: 1.5; }
  .shell { max-width: 1120px; margin: 0 auto; padding: 24px 16px; display: grid; grid-template-columns: 280px 1fr; gap: 20px; }
  @media (max-width: 860px) { .shell { grid-template-columns: 1fr; } }
  .card { background: #2b2d31; border: 1px solid #3f4147; border-radius: 12px; overflow: hidden; }
  .header { grid-column: 1 / -1; padding: 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; }
  .server { display: flex; align-items: center; gap: 14px; }
  .server img { width: 48px; height: 48px; border-radius: 12px; object-fit: cover; }
  .server h1 { font-size: 18px; color: #fff; }
  .meta { font-size: 12px; color: #949ba4; margin-top: 4px; }
  .badge { background: rgba(48, 128, 255, 0.16); color: #54a2ff; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; font-family: monospace; }
  .side-title { padding: 14px 16px; border-bottom: 1px solid #3f4147; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #b5bac1; }
  .participants { padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .participant { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 8px; background: #1e1f22; }
  .participant img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; }
  .p-info { flex: 1; min-width: 0; }
  .p-name { font-size: 12px; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-meta { font-size: 10px; color: #949ba4; font-family: monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-count { background: #35373c; color: #dbdee1; font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 999px; }
  .messages { padding: 8px 0; }
  .msg { display: flex; gap: 14px; padding: 10px 18px; }
  .msg:hover { background: rgba(255, 255, 255, 0.03); }
  .avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
  .msg-body { flex: 1; min-width: 0; }
  .msg-head { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; }
  .author { font-size: 14px; font-weight: 600; color: #fff; }
  .bot-tag { background: #5865f2; color: #fff; font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 4px; text-transform: uppercase; }
  .ts { font-size: 11px; color: #949ba4; font-family: monospace; }
  .content { font-size: 14px; white-space: pre-wrap; word-break: break-word; }
  .attachments { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .att-img { max-width: 340px; max-height: 260px; border-radius: 8px; border: 1px solid #3f4147; }
  .att-file { display: inline-block; background: #1e1f22; border: 1px solid #3f4147; padding: 6px 10px; border-radius: 6px; color: #54a2ff; font-size: 12px; text-decoration: none; }
</style>
</head>
<body>
<div class="shell">
  <div class="card header">
    <div class="server">
      <img src="${this.escape(doc.guildIconUrl || 'https://cdn.discordapp.com/embed/avatars/0.png')}" alt="" />
      <div>
        <h1>${this.escape(doc.guildName)} <span class="badge">#${this.escape(doc.ticketId)}</span></h1>
        <div class="meta">#${this.escape(doc.channelName)} · ${this.escape(doc.categoryKey)} · Opener ${this.escape(doc.openerName)} · Closed by ${this.escape(doc.closedByName)} · ${this.escape(created)}</div>
      </div>
    </div>
    <span class="badge">${this.escape(retention)}</span>
  </div>
  <div class="card">
    <div class="side-title">Participants (${participants.length})</div>
    <div class="participants">${participantsHtml}</div>
  </div>
  <div class="card">
    <div class="side-title">Messages (${doc.messages.length})</div>
    <div class="messages">${messagesHtml}</div>
  </div>
</div>
</body>
</html>`;
  }
}
