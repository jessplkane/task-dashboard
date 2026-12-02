'use server';

import { redirect } from 'next/navigation';
import { signOut } from '../lib/data/session';

export async function signOutAction() {
  await signOut();
  redirect('/sign-in');
}
