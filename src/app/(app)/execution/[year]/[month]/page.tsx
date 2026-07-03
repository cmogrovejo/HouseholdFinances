import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/catalog/db/schema';
import { getMonthExecution } from '@/execution/actions/get-month-execution';
import { getMonthSummaries } from '@/execution/actions/get-month-summaries';
import { ExecutionView } from '@/execution/components/ExecutionView';

interface PageProps {
  params: Promise<{ year: string; month: string }>;
}

export default async function ExecutionPage({ params }: PageProps) {
  const { year: yearParam, month: monthParam } = await params;
  const yearNumber = parseInt(yearParam, 10);
  const monthNumber = parseInt(monthParam, 10);

  if (isNaN(yearNumber) || isNaN(monthNumber) || monthNumber < 1 || monthNumber > 12) {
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

  const [execution, summaries] = await Promise.all([
    getMonthExecution(fiscalYear.id, monthNumber),
    getMonthSummaries(fiscalYear.id),
  ]);

  const monthName = new Date(yearNumber, monthNumber - 1).toLocaleString('es-AR', {
    month: 'long',
  });

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-bold capitalize">
          Ejecución — {monthName} {fiscalYear.year}
        </h1>
      </div>
      <ExecutionView execution={execution} year={fiscalYear.year} summaries={summaries} />
    </div>
  );
}
