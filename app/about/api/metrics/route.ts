import { NextResponse } from 'next/server';
import { getMetricsFor, getSiteVisitors } from '@/lib/portfolio/metrics';

// Live numbers for the overview, so the page shows them before anyone asks
export const revalidate = 3600;

export async function GET() {
  const [metrics, visitors] = await Promise.all([
    getMetricsFor(),
    getSiteVisitors(30),
  ]);
  return NextResponse.json({ metrics, visitors });
}
