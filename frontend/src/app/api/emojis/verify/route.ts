import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/security/SessionManager';

function extractEmojiMeta(raw: string): { id: string; name?: string; animated?: boolean } | null {
  const trimmed = raw.trim();
  if (/^\d{16,22}$/.test(trimmed)) {
    return { id: trimmed };
  }
  const tagMatch = trimmed.match(/^<(a?):([a-zA-Z0-9_~]+):(\d{16,22})>$/);
  if (tagMatch) {
    return {
      animated: tagMatch[1] === 'a',
      name: tagMatch[2],
      id: tagMatch[3],
    };
  }
  const urlMatch = trimmed.match(/cdn\.discordapp\.com\/emojis\/(\d{16,22})\.(gif|png|webp)/i);
  if (urlMatch) {
    return {
      id: urlMatch[1],
      animated: urlMatch[2].toLowerCase() === 'gif',
    };
  }
  return null;
}

export async function POST(request: NextRequest) {
  const sessions = new SessionManager();
  const session = await sessions.getUserSession();
  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { input?: string };
  const parsed = extractEmojiMeta(body.input || '');
  if (!parsed) {
    return NextResponse.json({ exists: false, error: 'Emoji not found on Discord' }, { status: 400 });
  }

  try {
    const gifUrl = `https://cdn.discordapp.com/emojis/${parsed.id}.gif?size=48`;
    const gifRes = await fetch(gifUrl, { method: 'HEAD' });
    if (gifRes.ok) {
      const safeName = parsed.name || 'emoji';
      return NextResponse.json({
        exists: true,
        id: parsed.id,
        name: safeName,
        animated: true,
        previewUrl: gifUrl,
        formatted: `<a:${safeName}:${parsed.id}>`,
      });
    }

    const pngUrl = `https://cdn.discordapp.com/emojis/${parsed.id}.png?size=48`;
    const pngRes = await fetch(pngUrl, { method: 'HEAD' });
    if (pngRes.ok) {
      const safeName = parsed.name || 'emoji';
      return NextResponse.json({
        exists: true,
        id: parsed.id,
        name: safeName,
        animated: false,
        previewUrl: pngUrl,
        formatted: `<:${safeName}:${parsed.id}>`,
      });
    }

    return NextResponse.json({ exists: false, error: 'Emoji not found on Discord' }, { status: 404 });
  } catch {
    return NextResponse.json({ exists: false, error: 'Emoji not found on Discord' }, { status: 502 });
  }
}