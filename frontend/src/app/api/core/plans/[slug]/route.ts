import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/Database';
import { SessionManager } from '@/lib/security/SessionManager';
import { PlanDocument } from '@/lib/types/domain';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const sessions = new SessionManager();
  const db = new Database();

  try {
    const admin = await sessions.getVerifiedAdmin(db);
    if (!admin) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const { slug } = await context.params;
    const body = (await request.json()) as Partial<PlanDocument>;
    const plansCol = await db.plans();
    const setFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name !== undefined) setFields.name = body.name;
    if (body.priceMonthly !== undefined) setFields.priceMonthly = body.priceMonthly;
    if (body.badgeColor !== undefined) setFields.badgeColor = body.badgeColor;
    if (body.limits !== undefined) setFields.limits = body.limits;

    await plansCol.updateOne({ slug: slug as PlanDocument['slug'] }, { $set: setFields });
    const updated = await plansCol.findOne({ slug: slug as PlanDocument['slug'] });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'database_unavailable' }, { status: 503 });
  }
}
