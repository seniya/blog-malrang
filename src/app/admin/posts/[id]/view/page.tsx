import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { SiteShell } from "@/components/layout/site-shell";
import { Markdown } from "@/components/posts/markdown";
import { db } from "@/db/client";
import { getPostById, getPostTaxonomyNames } from "@/features/posts/repository";
import { adminPageRedirect } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "나만 보기", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

export default async function PrivatePostPage({ params }: Props) {
  const requestHeaders = await headers();
  if (adminPageRedirect(new Request("https://blog.malrang.net/admin/posts/view", { headers: requestHeaders }))) redirect("/admin/login");

  const post = getPostById(db, (await params).id);
  if (!post || post.status !== "private") notFound();

  const taxonomy = getPostTaxonomyNames(db, post.id);
  return <SiteShell><article className="mx-auto max-w-3xl">
    <header className="mb-10 border-b border-slate-200 pb-8 dark:border-slate-800">
      <p className="mb-3 text-sm font-medium text-slate-500">나만 보기 · 관리자 전용</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{post.title}</h1>
      {post.excerpt && <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-300">{post.excerpt}</p>}
      <p className="mt-4 text-sm text-slate-500">{taxonomy.categories.map((item) => item.name).join(" · ")} {taxonomy.tags.map((item) => `#${item.name}`).join(" ")}</p>
      <Link className="mt-5 inline-block text-sm underline" href={`/admin/posts/${post.id}/edit`}>글 수정</Link>
    </header>
    <Markdown content={post.content} />
  </article></SiteShell>;
}
