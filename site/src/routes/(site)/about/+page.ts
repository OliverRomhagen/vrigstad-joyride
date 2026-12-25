import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// the marketing page is the site's front page now; the old address still works
export const prerender = true;
export const load = () => redirect(308, resolve('/(site)'));
