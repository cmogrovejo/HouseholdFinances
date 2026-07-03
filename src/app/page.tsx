import { redirect } from 'next/navigation';
import { desc } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/dashboard/db/schema';

export default async function Home() {
  const currentYear = new Date().getFullYear();

  // Find the most recent fiscal year, or create the current one on first run
  const existing = await db
    .select({ year: fiscalYears.year })
    .from(fiscalYears)
    .orderBy(desc(fiscalYears.year))
    .limit(1);

  if (existing.length > 0) {
    redirect(`/dashboard/${existing[0].year}`);
  }

  // First time: auto-create the current fiscal year
  await db.insert(fiscalYears).values({ year: currentYear });
  redirect(`/dashboard/${currentYear}`);
}
