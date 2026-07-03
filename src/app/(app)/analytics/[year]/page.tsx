import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/catalog/db/schema';
import { getAnalytics } from '@/analytics/actions/get-analytics';
import { AnalyticsDashboard } from '@/analytics/components/AnalyticsDashboard';

interface PageProps {
  params: Promise<{ year: string }>;
}

export default async function AnalyticsPage({ params }: PageProps) {
  const { year: yearParam } = await params;
  const yearNumber = parseInt(yearParam, 10);

  if (isNaN(yearNumber)) {
    notFound();
  }

  const [fiscalYear] = await db
    .select({ id: fiscalYears.id, year: fiscalYears.year })
    .from(fiscalYears)
    .where(eq(fiscalYears.year, yearNumber))
    .limit(1);

  if (!fiscalYear) {
    notFound();
  }

  const summary = await getAnalytics(fiscalYear.id);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Analítica {fiscalYear.year}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Proyecciones y desvíos en tiempo real sobre los datos del año.
        </p>
      </div>
      <AnalyticsDashboard summary={summary} />
    </div>
  );
}
