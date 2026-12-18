import { NextResponse } from 'next/server';
import { getCurrentUserProfile } from '@/lib/db';
import { getUsageSnapshot } from '@/lib/usage-limits';

export async function GET() {
  const profile = await getCurrentUserProfile();
  const usage = await getUsageSnapshot(profile);
  return NextResponse.json({ success: true, usage });
}
