import Link from 'next/link';
import { BookOpen, Download, Shirt, Library, ChevronRight } from 'lucide-react';
import { flattenForSelect } from '@/lib/categories';
import type { Category } from '@/types';

interface ProductSidebarProps {
  categories: Category[];
}

const CORE_SLUGS = new Set(['merch', 'downloads', 'ebooks']);

export default function ProductSidebar({ categories }: ProductSidebarProps) {
  const categoryLinks = flattenForSelect(categories).filter((category) => {
    const source = categories.find((item) => item.id === category.id);
    return source && !CORE_SLUGS.has(source.slug);
  });

  return (
    <aside className="w-full shrink-0 lg:w-60">
      <div className="rounded-xl border border-charcoal/10 bg-white p-5 lg:sticky lg:top-24">
        <h2 className="mb-4 font-serif text-lg text-charcoal">Browse Products</h2>
        <nav aria-label="Product sections" className="space-y-1">
          <Link href="/shop" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-charcoal/75 transition hover:bg-gold/10 hover:text-charcoal">
            <Shirt className="h-4 w-4 shrink-0" /> Merch
          </Link>
          <Link href="/books" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-charcoal/75 transition hover:bg-gold/10 hover:text-charcoal">
            <BookOpen className="h-4 w-4 shrink-0" /> Books
          </Link>
          <Link href="/downloads" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-charcoal/75 transition hover:bg-gold/10 hover:text-charcoal">
            <Download className="h-4 w-4 shrink-0" /> Downloads
          </Link>
          <Link href="/ebooks" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-charcoal/75 transition hover:bg-gold/10 hover:text-charcoal">
            <Library className="h-4 w-4 shrink-0" /> eBooks
          </Link>
        </nav>

        {categoryLinks.length > 0 && (
          <div className="mt-5 border-t border-charcoal/10 pt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/45">Collections</h3>
            <nav aria-label="Product collections" className="space-y-1">
              {categoryLinks.map((category) => (
                <Link
                  key={category.id}
                  href={`/c/${categories.find((item) => item.id === category.id)?.slug ?? ''}`}
                  className="flex items-center gap-2 rounded-lg py-2 pr-2 text-sm text-charcoal/65 transition hover:bg-gold/10 hover:text-charcoal"
                  style={{ paddingLeft: `${12 + category.depth * 12}px` }}
                >
                  {category.depth > 0 && <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />}
                  <span>{category.label.split(' › ').at(-1)}</span>
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>
    </aside>
  );
}
