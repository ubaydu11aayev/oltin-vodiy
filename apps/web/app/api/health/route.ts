import { healthy } from '../../../components/data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ok = await healthy();
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
