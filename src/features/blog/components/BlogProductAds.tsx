import Link from 'next/link';
import Image from 'next/image';
import { BookOpen, Download, Shirt, Sparkles, ArrowUpRight } from 'lucide-react';
import { buildTree, publicCategories } from '@/lib/categories';
import type { Category } from '@/types';

type Props = { categories: Category[]; images: { merch?: string | null; books?: string | null; downloads?: string | null; ebooks?: string | null } };

const promotions = [
  { slug: 'merch', title: 'Wear Your Faith', eyebrow: 'HA GEEZ MERCH', description: 'Explore apparel and faith-inspired goods.', href: '/merch', action: 'Shop merch', Icon: Shirt, tone: 'from-amber-100 to-orange-50' },
  { slug: 'books', title: 'Read & Discover', eyebrow: 'FEATURED BOOKS', description: 'Explore books on Ethiopian Orthodox heritage.', href: '/books', action: 'Browse books', Icon: BookOpen, tone: 'from-stone-100 to-amber-50' },
  { slug: 'downloads', title: 'Resources for Study', eyebrow: 'DIGITAL DOWNLOADS', description: 'Find guides, prayers and useful resources.', href: '/downloads', action: 'View downloads', Icon: Download, tone: 'from-emerald-50 to-teal-50' },
  { slug: 'ebooks', title: 'Take a Book Anywhere', eyebrow: 'EBOOK COLLECTION', description: 'Discover digital books for reading anywhere.', href: '/ebooks', action: 'Explore eBooks', Icon: Sparkles, tone: 'from-violet-50 to-fuchsia-50' },
] as const;

export default function BlogProductAds({ categories, images }: Props) {
  const roots = buildTree(publicCategories(categories));

  return (
    <aside aria-label="Featured HaGeez collections" className="order-1 min-w-0 space-y-4 xl:sticky xl:top-8">
      <div className="px-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5a4631]">Explore HaGeez</p>
        <h2 className="mt-1 font-serif text-lg font-semibold text-brown">Featured collections</h2>
      </div>

      {promotions.map(({ slug, title, eyebrow, description, href, action, Icon, tone }) => {
        const root = roots.find((item) => item.slug === slug);
        const children = root?.children ?? [];
        return (
          <section key={slug} className="group overflow-hidden rounded-xl border border-[#d8c6a5] bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="relative aspect-[16/10] overflow-hidden bg-[#f2eadb]">
              {images[slug as keyof typeof images] ? <Image src={images[slug as keyof typeof images]!} alt={`${title} product`} fill sizes="220px" className="object-cover transition-transform duration-300 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-[#e9dfcc]"><Icon aria-hidden="true" className="h-12 w-12 text-[#55402b]" strokeWidth={1.4} /></div>}
              <span className="absolute left-3 top-3 rounded-full border border-white/90 bg-white px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-[#342315] shadow-sm">{eyebrow}</span>
            </div>
            <div className="bg-white p-4">
              <h3 className="font-serif text-lg font-bold leading-tight text-[#2b1d12]">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#514638]">{description}</p>
              <Link href={href} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#5a3518] underline decoration-[#a87936] underline-offset-4 hover:text-[#8a4b16]">
                {action}<ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
            {children.length > 0 && (
              <div className="border-t border-[#e5dccd] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#62513d]">Shop by collection</p>
                <ul className="mt-2 space-y-1.5">
                  {children.slice(0, 4).map((child) => (
                    <li key={child.id}>
                      <Link href={`/c/${child.slug}`} className="block truncate text-sm font-medium text-[#3f3428] transition-colors hover:text-[#8a4b16]">{child.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="border-t border-[#e5dccd] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-[#62513d]">Featured HaGeez collection</p>
          </section>
        );
      })}

      {roots.filter((root) => !['merch', 'downloads', 'ebooks'].includes(root.slug)).map((root) => (
        <section key={root.id} className="rounded-xl border border-[#d8c6a5] bg-white p-4 shadow-sm">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-charcoal/40">Explore collection</p>
          <h3 className="mt-1 font-serif text-base font-semibold text-[#2b1d12]">{root.name}</h3>
          {root.description && <p className="mt-1 text-sm leading-relaxed text-[#514638]">{root.description}</p>}
          <Link href={`/c/${root.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#5a3518] underline decoration-[#a87936] underline-offset-4 hover:text-[#8a4b16]">Explore collection <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </section>
      ))}
    </aside>
  );
}
