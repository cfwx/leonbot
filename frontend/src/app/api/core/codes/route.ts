import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { GiftCodeDocument } from '@/lib/types/domain';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

export async function GET() {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const codes = await (await db.giftCodes()).find({}).sort({ createdAt: -1 }).toArray();
    return NextResponse.json(codes);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      planSlug?: 'plus' | 'ultra';
      durationDays?: number;
      maxUses?: number;
      quantity?: number;
      customCode?: string;
    };

    const planSlug = body.planSlug === 'ultra' ? 'ultra' : 'plus';
    const durationDays = Math.max(0, Math.min(3650, Math.floor(Number(body.durationDays ?? 30))));
    const maxUses = Math.max(1, Math.min(1000, Math.floor(Number(body.maxUses ?? 1))));
    const quantity = body.customCode
      ? 1
      : Math.max(1, Math.min(25, Math.floor(Number(body.quantity ?? 1))));

    const col = await db.giftCodes();
    const now = new Date();
    const created: GiftCodeDocument[] = [];

    for (let i = 0; i < quantity; i += 1) {
      const code = body.customCode
        ? body.customCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32)
        : `LEON-${randomSegment(4)}-${randomSegment(4)}`;

      if (!code || code.length < 4) {
        return NextResponse.json({ error: 'invalid_code_format' }, { status: 400 });
      }

      const doc: GiftCodeDocument = {
        code,
        planSlug,
        durationDays,
        maxUses,
        uses: 0,
        active: true,
        createdBy: admin.username,
        createdAt: now,
        redemptions: [],
      };
      await col.insertOne(doc);
      created.push(doc);
    }

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('E11000')) {
      return NextResponse.json({ error: 'code_already_exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
