import { cookies } from 'next/headers';
import { CatalogError } from '@/catalog/lib/errors';

export async function assertAuthenticated(): Promise<void> {
  const cookieStore = await cookies();
  if (!cookieStore.get('finanzas_session')?.value) {
    throw new CatalogError('UNAUTHORIZED', 'No autorizado.');
  }
}
