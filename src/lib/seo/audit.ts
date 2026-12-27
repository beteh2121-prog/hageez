import { absoluteSeoImage, cleanSeoText } from '@/lib/utils/buildSeoMetadata';

const SITE_NAME = 'Ethiopian Orthodox Heritage';
const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 160;

export type SeoAuditKind = 'Merchandise' | 'Download' | 'Book' | 'Blog article';

export interface SeoAuditInput {
  id: string;
  kind: SeoAuditKind;
  title: string;
  author?: string | null;
  publicPath: string;
  adminPath: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  socialImageUrl?: string | null;
  fallbackImageUrl?: string | null;
  sourceDescription?: string | null;
  canonicalUrl?: string | null;
}

export interface SeoAuditItem {
  id: string;
  kind: SeoAuditKind;
  title: string;
  publicPath: string;
  adminPath: string;
  seoTitle: string;
  seoDescription: string;
  suggestedTitle: string;
  suggestedDescription: string;
  descriptionSuggestionIsGeneric: boolean;
  socialImageStatus: 'Custom image' | 'Fallback image' | 'Missing image';
  canonicalUrl: string;
  issues: string[];
  needsAttention: boolean;
  duplicateTitle: boolean;
  duplicateDescription: boolean;
}

export interface SeoAuditSummary {
  total: number;
  missingTitle: number;
  missingDescription: number;
  missingImage: number;
  duplicateTitle: number;
  duplicateDescription: number;
  ready: number;
}

function truncateAtWord(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  const clipped = value.slice(0, maxLength + 1);
  const lastSpace = clipped.lastIndexOf(' ');
  return (lastSpace >= Math.floor(maxLength * 0.65) ? clipped.slice(0, lastSpace) : clipped.slice(0, maxLength)).trim();
}

function makeSuggestedTitle(title: string, author?: string | null): string {
  const cleanTitle = cleanSeoText(title) || 'Untitled content';
  const subject = [cleanTitle, cleanSeoText(author)].filter(Boolean).join(author ? ' by ' : '');
  const fullTitle = subject.toLowerCase().includes(SITE_NAME.toLowerCase())
    ? subject
    : `${subject} | ${SITE_NAME}`;
  return truncateAtWord(fullTitle, TITLE_LIMIT);
}

function makeSuggestedDescription(title: string, sourceDescription?: string | null): {
  value: string;
  isGeneric: boolean;
} {
  const source = cleanSeoText(sourceDescription);
  if (source) return { value: truncateAtWord(source, DESCRIPTION_LIMIT), isGeneric: false };
  const cleanTitle = cleanSeoText(title) || 'this resource';
  return {
    value: truncateAtWord(`Explore ${cleanTitle} from ${SITE_NAME}.`, DESCRIPTION_LIMIT),
    isGeneric: true,
  };
}

function baseIssues(
  item: Omit<SeoAuditItem, 'issues' | 'needsAttention' | 'duplicateTitle' | 'duplicateDescription'>,
  sourceDescriptionLength: number,
): string[] {
  const issues: string[] = [];
  if (!item.seoTitle) issues.push('Custom SEO title missing; the site fallback is active.');
  if (!item.seoDescription) issues.push('Custom SEO description missing; the source-description fallback is active.');
  if (!item.seoDescription && sourceDescriptionLength > 0 && sourceDescriptionLength < 70) {
    issues.push('Source description is very short; add accurate, page-specific detail before using it as a search snippet.');
  }
  if (item.socialImageStatus === 'Missing image') issues.push('No valid social image or image fallback is available.');
  if (item.seoTitle.length > TITLE_LIMIT) issues.push(`Custom SEO title is ${item.seoTitle.length - TITLE_LIMIT} characters over the ${TITLE_LIMIT}-character guide.`);
  if (item.seoDescription.length > DESCRIPTION_LIMIT) issues.push(`Custom SEO description is ${item.seoDescription.length - DESCRIPTION_LIMIT} characters over the ${DESCRIPTION_LIMIT}-character guide.`);
  return issues;
}

export function buildSeoAuditItems(inputs: SeoAuditInput[]): SeoAuditItem[] {
  const initial = inputs.map((input) => {
    const seoTitle = cleanSeoText(input.seoTitle);
    const seoDescription = cleanSeoText(input.seoDescription);
    const customImage = absoluteSeoImage(input.socialImageUrl);
    const fallbackImage = absoluteSeoImage(input.fallbackImageUrl);
    const suggestion = makeSuggestedDescription(input.title, input.sourceDescription);
    const base = {
      id: input.id,
      kind: input.kind,
      title: cleanSeoText(input.title) || 'Untitled content',
      publicPath: input.publicPath,
      adminPath: input.adminPath,
      seoTitle,
      seoDescription,
      suggestedTitle: makeSuggestedTitle(input.title, input.author),
      suggestedDescription: suggestion.value,
      descriptionSuggestionIsGeneric: suggestion.isGeneric,
      socialImageStatus: customImage ? 'Custom image' as const : fallbackImage ? 'Fallback image' as const : 'Missing image' as const,
      canonicalUrl: cleanSeoText(input.canonicalUrl),
    };
    return {
      ...base,
      issues: baseIssues(base, cleanSeoText(input.sourceDescription).length),
      needsAttention: false,
      duplicateTitle: false,
      duplicateDescription: false,
    };
  });

  const titleGroups = new Map<string, string[]>();
  const descriptionGroups = new Map<string, string[]>();
  for (const item of initial) {
    const titleKey = item.seoTitle.toLowerCase();
    const descriptionKey = item.seoDescription.toLocaleLowerCase();
    if (titleKey) titleGroups.set(titleKey, [...(titleGroups.get(titleKey) ?? []), item.id]);
    if (descriptionKey) descriptionGroups.set(descriptionKey, [...(descriptionGroups.get(descriptionKey) ?? []), item.id]);
  }

  return initial.map((item) => {
    const duplicateTitle = (titleGroups.get(item.seoTitle.toLocaleLowerCase())?.length ?? 0) > 1 && !!item.seoTitle;
    const duplicateDescription = (descriptionGroups.get(item.seoDescription.toLocaleLowerCase())?.length ?? 0) > 1 && !!item.seoDescription;
    const issues = [...item.issues];
    if (duplicateTitle) issues.push('Custom SEO title duplicates another indexable page.');
    if (duplicateDescription) issues.push('Custom SEO description duplicates another indexable page.');
    return {
      ...item,
      issues,
      duplicateTitle,
      duplicateDescription,
      needsAttention: issues.length > 0,
    };
  });
}

export function summarizeSeoAudit(items: SeoAuditItem[]): SeoAuditSummary {
  return {
    total: items.length,
    missingTitle: items.filter((item) => !item.seoTitle).length,
    missingDescription: items.filter((item) => !item.seoDescription).length,
    missingImage: items.filter((item) => item.socialImageStatus === 'Missing image').length,
    duplicateTitle: items.filter((item) => item.duplicateTitle).length,
    duplicateDescription: items.filter((item) => item.duplicateDescription).length,
    ready: items.filter((item) => !item.needsAttention).length,
  };
}
