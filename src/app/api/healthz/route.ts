export const dynamic = 'force-dynamic';

// Liveness only: intentionally no session, storage read, or upstream traffic.
export function GET() {
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
