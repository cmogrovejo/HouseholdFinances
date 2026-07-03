'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const SESSION_COOKIE = 'finanzas_session';

export async function login(
  _prev: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  const validUser = 'admin';
  const validPassword = process.env.ADMIN_PASSWORD ?? 'finanzas2026';

  if (username !== validUser || password !== validPassword) {
    return { error: 'Credenciales inválidas.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, '1', {
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  redirect('/');
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect('/login');
}
