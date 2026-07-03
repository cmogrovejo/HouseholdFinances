'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { logout } from '@/app/login/actions';

const SECTIONS = [
  { label: 'Catálogo', segment: 'catalog' },
  { label: 'Presupuesto', segment: 'budget' },
  { label: 'Ejecución', segment: 'execution' },
  { label: 'Analítica', segment: 'analytics' },
] as const;

export function NavBar() {
  const pathname = usePathname();
  const parts = pathname.split('/');
  const activeSegment = parts[1];
  const yearFromPath = parseInt(parts[2], 10);
  const year = isNaN(yearFromPath) ? new Date().getFullYear() : yearFromPath;

  return (
    <nav className="border-b bg-white sticky top-0 z-10">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <Link
            href={`/dashboard/${year}`}
            className="font-semibold text-sm text-gray-900 hover:text-gray-600 transition-colors"
          >
            FinanzasHogar {year}
          </Link>
          <div className="flex items-center gap-1">
            {SECTIONS.map(({ label, segment }) => {
              const isActive = activeSegment === segment;
              return (
                <Link
                  key={segment}
                  href={`/${segment}/${year}`}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-gray-900 text-white'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  {label}
                </Link>
              );
            })}
            <form action={logout}>
              <button
                type="submit"
                className="ml-2 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              >
                Salir
              </button>
            </form>
          </div>
        </div>
      </div>
    </nav>
  );
}
