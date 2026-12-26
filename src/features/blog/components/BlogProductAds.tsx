import Link from 'next/link';
import { BookOpen, Download, Shirt, Sparkles, ArrowUpRight } from 'lucide-react';
import { buildTree, publicCategories } from '@/lib/categories';
import type { Category } from '@/types';

type Props = { categories: Category[] };

const promotions = [
  { slug: 'merch', title: 'Wear Your Faith', eyebrow: 'HA GEEZ MERCH', description: 'Explore apparel and faith-inspired goods.', href: '/merch', action: 'Shop merch', Icon: Shirt, tone: 'from-amber-100 to-orange-50' },
  { slug: 'books', title: 'Read & Discover', eyebrow: 'FEATURED BOOKS', description: 'Explore books on Ethiopian Orthodox heritage.', href: '/books', action: 'Browse books', Icon: BookOpen, tone: 'from-stone-100 to-amber-50' },
  { slug: 'downloads', title: 'Resources for Study', eyebrow: 'DIGITAL DOWNLOADS', description: 'Find guides, prayers and useful resources.', href: '/downloads', action: 'View downloads', Icon: Download, tone: 'from-emerald-50 to-teal-50' },
  { slug: 'ebooks', title: 'Take a Book Anywhere', eyebrow: 'EBOOK COLLECTION', description: 'Discover digital books for reading anywhere.', href: '/ebooks', action: 'Explore eBooks', Icon: Sparkles, tone: 'from-violet-50 to-fuchsia-50' },
] as const;

export default function BlogProductAds({ categories }: Props) {
  const roots = buildTree(publicCategories(categories));

  return (
    <aside aria-label="Featured HaGeez collections" className="order-1 min-w-0 space-y-4 xl:sticky xl:top-8">
      <div className="px-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal/45">Explore HaGeez</p>
        <h2 className="mt-1 font-serif text-lg font-semibold text-brown">Featured collections</h2>
      </div>

      {promotions.map(({ slug, title, eyebrow, description, href, action, Icon, tone }) => {
        const root = roots.find((item) => item.slug === slug);
        const children = root?.children ?? [];
        return (
          <section key={slug} className="group overflow-hidden rounded-xl border border-gold/20 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className={`relative bg-gradient-to-br ${tone} p-4`}>
              <span className="inline-flex rounded-full border border-white/80 bg-white/70 px-2 py-1 text-[9px] font-bold tracking-[0.16em] text-brown/70">{eyebrow}</span>
              <Icon aria-hidden="true" className="absolute right-4 top-4 h-8 w-8 text-brown/25" strokeWidth={1.4} />
              <h3 className="mt-3 font-serif text-lg font-bold leading-tight text-brown">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-charcoal/65">{description}</p>
              <Link href={href} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brown underline decoration-gold/60 underline-offset-4 hover:text-gold">
                {action}<ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>
            {children.length > 0 && (
              <div className="border-t border-gold/10 px-4 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-charcoal/40">Shop by collection</p>
                <ul className="mt-2 space-y-1.5">
                  {children.slice(0, 4).map((child) => (
                    <li key={child.id}>
                      <Link href={`/c/${child.slug}`} className="block truncate text-xs text-charcoal/70 transition-colors hover:text-gold">{child.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="border-t border-gold/10 px-4 py-2 text-[9px] uppercase tracking-[0.14em] text-charcoal/35">Sponsored collection · HaGeez</p>
          </section>
        );
      })}

      {roots.filter((root) => !['merch', 'downloads', 'ebooks'].includes(root.slug)).map((root) => (
        <section key={root.id} className="rounded-xl border border-gold/20 bg-white p-4 shadow-sm">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-charcoal/40">Explore collection</p>
          <h3 className="mt-1 font-serif text-base font-semibold text-brown">{root.name}</h3>
          {root.description && <p className="mt-1 text-xs leading-relaxed text-charcoal/60">{root.description}</p>}
          <Link href={`/c/${root.slug}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brown underline decoration-gold/60 underline-offset-4 hover:text-gold">Explore collection <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </section>
      ))}
    </aside>
  );
}
