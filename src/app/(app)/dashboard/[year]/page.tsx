import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { eq, count } from 'drizzle-orm';
import { db } from '@/db/index';
import { fiscalYears } from '@/catalog/db/schema';
import { conceptBudgets } from '@/budget/db/schema';

interface PageProps {
  params: Promise<{ year: string }>;
}

export default async function DashboardPage({ params }: PageProps) {
  const { year: yearParam } = await params;
  const yearNumber = parseInt(yearParam, 10);

  if (isNaN(yearNumber)) notFound();

  const [fiscalYear] = await db
    .select({ id: fiscalYears.id, year: fiscalYears.year })
    .from(fiscalYears)
    .where(eq(fiscalYears.year, yearNumber))
    .limit(1);

  if (!fiscalYear) notFound();

  const [{ total }] = await db
    .select({ total: count() })
    .from(conceptBudgets)
    .where(eq(conceptBudgets.fiscalYearId, fiscalYear.id));

  const hasBudget = total > 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Año {fiscalYear.year}
        </h1>
        <p className="text-sm text-gray-500 mt-1">Panel de control</p>
      </div>

      {!hasBudget ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
          <p className="text-gray-500 text-sm mb-1">
            Todavía no configuraste un presupuesto para {fiscalYear.year}.
          </p>
          <p className="text-gray-400 text-xs mb-6">
            Definí los montos para cada concepto y empezá a llevar el control.
          </p>
          <Link
            href={`/budget/${fiscalYear.year}`}
            className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
          >
            Crear presupuesto
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SECTIONS.map(({ label, description, segment }) => (
            <Link
              key={segment}
              href={`/${segment}/${fiscalYear.year}`}
              className="group rounded-xl border border-gray-200 bg-white p-5 hover:border-gray-400 hover:shadow-sm transition-all"
            >
              <p className="font-semibold text-gray-900 group-hover:text-gray-700">
                {label}
              </p>
              <p className="text-xs text-gray-400 mt-1">{description}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const SECTIONS = [
  {
    label: 'Presupuesto',
    description: 'Revisá o ajustá los montos del año.',
    segment: 'budget',
  },
  {
    label: 'Ejecución',
    description: 'Cargá los gastos reales del mes.',
    segment: 'execution',
  },
  {
    label: 'Analítica',
    description: 'Proyecciones y desvíos en tiempo real.',
    segment: 'analytics',
  },
  {
    label: 'Catálogo',
    description: 'Administrá categorías y conceptos.',
    segment: 'catalog',
  },
] as const;
