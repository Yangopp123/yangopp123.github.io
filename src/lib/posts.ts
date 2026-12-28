import { getCollection, type CollectionEntry } from 'astro:content';
import {
  getCategoryByLabel,
  type CategoryInfo,
  type CategoryLabel,
} from '../data/categories';

export type Post = CollectionEntry<'posts'>;

/** 生产环境隐藏草稿，本地开发时仍可预览。 */
export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection('posts');
  return posts
    .filter((post) => !import.meta.env.PROD || !post.data.draft)
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export async function getPostsInCategory(category: CategoryLabel): Promise<Post[]> {
  return (await getPublishedPosts()).filter((post) => post.data.category === category);
}

export function getCategoryOfPost(post: Post): CategoryInfo {
  return getCategoryByLabel(post.data.category);
}

export function postPath(id: string): string {
  return `/posts/${id}/`;
}

/** 粗略估算：中文按 300 字/分钟，拉丁词按 200 词/分钟混算。 */
export function estimateReadingMinutes(post: Post): number {
  const body = (post.body ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const cjk = (body.match(/[\u3400-\u9fff]/g) ?? []).length;
  const words = (body.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  return Math.max(1, Math.ceil((cjk + words * 1.5) / 300));
}

export function countPostCharacters(post: Post): number {
  return (post.body ?? '').replace(/\s+/g, '').length;
}

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Shanghai',
});

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

const shortDateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Shanghai',
});

export function formatDateShort(date: Date): string {
  return shortDateFormatter.format(date).replaceAll('/', '.');
}
