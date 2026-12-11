import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export function createClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Llamado desde un Server Component: se ignora.
          }
        },
      },
    }
  );
}

/** Carga todo el contenido público del sitio. */
export async function loadSiteData() {
  const sb = createClient();
  const by = (t, extra) => {
    let q = sb.from(t).select('*');
    if (extra !== 'all') q = q.eq('active', true);
    return q.order('sort', { ascending: true });
  };
  const [settings, categories, products, flowers, colors, wraps, ribbonTypes, ribbonColors, cards, phrases] =
    await Promise.all([
      sb.from('settings').select('*').eq('id', 1).maybeSingle(),
      by('categories'),
      sb.from('products').select('*').eq('active', true).order('sort', { ascending: true }).order('created_at', { ascending: false }),
      by('flowers'),
      by('colors'),
      by('wraps'),
      by('ribbon_types'),
      by('ribbon_colors'),
      by('cards'),
      by('phrases'),
    ]);
  const errors = [settings, categories, products, flowers, colors, wraps, ribbonTypes, ribbonColors, cards, phrases]
    .map((r) => r.error?.message)
    .filter(Boolean);
  return {
    errors,
    settings: settings.data || {},
    categories: categories.data || [],
    products: products.data || [],
    flowers: flowers.data || [],
    colors: colors.data || [],
    wraps: wraps.data || [],
    ribbonTypes: ribbonTypes.data || [],
    ribbonColors: ribbonColors.data || [],
    cards: cards.data || [],
    phrases: phrases.data || [],
  };
}
