export const CATEGORY_SLUGS = ['essays', 'notes', 'arguments'] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORY_LABELS = ['随笔', '记录', '议论文'] as const;
export type CategoryLabel = (typeof CATEGORY_LABELS)[number];

export interface CategoryInfo {
  slug: CategorySlug;
  label: CategoryLabel;
  english: string;
  number: string;
  description: string;
}

export const CATEGORIES: readonly CategoryInfo[] = [
  {
    slug: 'essays',
    label: '随笔',
    english: 'Essays',
    number: '01',
    description: '不赶时间的观察与感受，把日常里的一点亮光留下来。',
  },
  {
    slug: 'notes',
    label: '记录',
    english: 'Notes',
    number: '02',
    description: '学习、阅读与生活留下的线索；不为了完整，只为了不忘记。',
  },
  {
    slug: 'arguments',
    label: '议论文',
    english: 'Arguments',
    number: '03',
    description: '把问题想深一点，把观点讲清楚一点；允许分歧，也期待更好的问题。',
  },
];

export function getCategory(slug: string): CategoryInfo | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}

export function getCategoryByLabel(label: CategoryLabel): CategoryInfo {
  const category = CATEGORIES.find((item) => item.label === label);
  if (!category) {
    throw new Error(`Unknown category: ${label}`);
  }
  return category;
}

export function categoryPath(category: CategoryInfo | CategorySlug): string {
  const slug = typeof category === 'string' ? category : category.slug;
  return `/categories/${slug}/`;
}
