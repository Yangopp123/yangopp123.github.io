import {
  SITE_AUTHOR,
  SITE_DESCRIPTION,
  SITE_REPOSITORY,
  SITE_TITLE,
  SITE_URL,
} from '../consts';
import { postPath, type Post } from './posts';

export type JsonLd = Record<string, unknown>;

const absolute = (path: string): string => new URL(path, SITE_URL).toString();

export const websiteSchema: JsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_TITLE,
  alternateName: "Yang's Journal",
  url: `${SITE_URL}/`,
  description: SITE_DESCRIPTION,
  inLanguage: 'zh-CN',
  author: { '@id': `${SITE_URL}/#person` },
};

export const personSchema: JsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: SITE_AUTHOR,
  url: absolute('/about/'),
  sameAs: [SITE_REPOSITORY],
};

export interface BreadcrumbItem {
  name: string;
  path?: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: absolute(item.path) } : {}),
    })),
  };
}

export function articleSchema(
  post: Post,
  options: { path?: string; image?: string } = {},
): JsonLd {
  const path = options.path ?? postPath(post.id);
  const published = post.data.pubDate.toISOString();
  const modified = (post.data.updatedDate ?? post.data.pubDate).toISOString();

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${absolute(path)}#article`,
    headline: post.data.title,
    description: post.data.description,
    datePublished: published,
    dateModified: modified,
    inLanguage: 'zh-CN',
    articleSection: post.data.category,
    keywords: post.data.tags.join(', '),
    url: absolute(path),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absolute(path),
    },
    author: { '@id': `${SITE_URL}/#person` },
    publisher: { '@id': `${SITE_URL}/#person` },
    isPartOf: { '@id': `${SITE_URL}/#website` },
    ...(options.image ? { image: absolute(options.image) } : {}),
  };
}

export function collectionSchema(options: {
  name: string;
  description: string;
  path: string;
  posts?: Post[];
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${absolute(options.path)}#page`,
    name: options.name,
    description: options.description,
    url: absolute(options.path),
    inLanguage: 'zh-CN',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    ...(options.posts?.length
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: options.posts.map((post, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: absolute(postPath(post.id)),
              name: post.data.title,
            })),
          },
        }
      : {}),
  };
}
