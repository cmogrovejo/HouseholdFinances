import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/catalog/db/schema';
import { getBudget } from '@/budget/actions/get-budget';
import { BudgetView } from '@/budget/components/BudgetView';

interface PageProps {
  params: Promise<{ year: string }>;
}

export default async function BudgetPage({ params }: PageProps) {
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

  const initialData = await getBudget(fiscalYear.id);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Presupuesto {fiscalYear.year}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Definí el monto mensual de cada concepto. Los gastos anuales se
          amortizarán automáticamente.
        </p>
      </div>
      <BudgetView initialData={initialData} fiscalYearId={fiscalYear.id} />
    </div>
  );
}
