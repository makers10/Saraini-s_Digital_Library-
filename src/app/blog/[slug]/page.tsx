import { notFound } from "next/navigation";
import {
  BLOG_POSTS,
  getBlogPostBySlug,
  getRelatedPosts,
} from "@/data/blogPosts";
import { BlogArticleView } from "@/components/BlogArticleView";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const related = getRelatedPosts(post);
  return <BlogArticleView post={post} related={related} />;
}
