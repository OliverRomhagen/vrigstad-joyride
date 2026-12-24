import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// the marketing page was here until it became the site's front page: a link to the old address carries on there
export const prerender = true;
export const load = () => redirect(308, resolve('/(site)'));
