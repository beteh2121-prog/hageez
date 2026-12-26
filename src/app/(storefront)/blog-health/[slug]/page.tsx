export const dynamic = 'force-dynamic';

export default function StorefrontDynamicBlogHealthPage({ params }: { params: { slug: string } }) {
  return <main><h1>Storefront dynamic blog health</h1><p>Slug: {params.slug}</p></main>;
}
