export const revalidate = 600;

export async function generateStaticParams() {
  return [];
}

export default function BlogPostPage() {
  return (
    <main>
      <h1>Blog article route restoration probe</h1>
      <p>Testing the generateStaticParams export independently.</p>
    </main>
  );
}
