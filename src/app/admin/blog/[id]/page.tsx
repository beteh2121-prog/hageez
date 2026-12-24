import BlogPostEditor from '@/components/admin/BlogPostEditor';

export default function EditBlogPostPage({ params }: { params: { id: string } }) {
  return <BlogPostEditor postId={params.id} />;
}
