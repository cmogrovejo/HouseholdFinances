import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/catalog/db/schema';
import { getCatalog } from '@/catalog/actions/get-catalog';
import { CatalogView } from '@/catalog/components/CatalogView';

interface PageProps {
  params: Promise<{ year: string }>;
}

export default async function CatalogPage({ params }: PageProps) {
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

  const initialData = await getCatalog(fiscalYear.id, false);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Catálogo {fiscalYear.year}</h1>
      </div>
      <CatalogView
        initialData={initialData}
        fiscalYearId={fiscalYear.id}
        currentYear={fiscalYear.year}
      />
    </div>
  );
}
