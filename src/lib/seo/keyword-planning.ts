/**
 * Provider-neutral keyword planning helpers.
 *
 * Keyword groups are lexical suggestions only. They do not imply shared SERP
 * intent, ranking opportunity, volume, difficulty, or traffic potential.
 */

export type PlanningContentType =
  | 'blog_article'
  | 'merchandise'
  | 'book'
  | 'ebook'
  | 'digital_download'
  | 'collection_category';

export type PlanningIntent =
  | 'informational'
  | 'navigational'
  | 'commercial-investigation'
  | 'transactional'
  | 'mixed'
  | 'unclear';

export type ContentTypeFit = 'aligned' | 'conditional' | 'misaligned' | 'unclear';

export interface ContentTypeFitAssessment {
  contentType: PlanningContentType;
  intent: PlanningIntent;
  fit: ContentTypeFit;
  rationale: string;
}

export interface KeywordCandidate {
  term: string;
  source?: 'editor' | 'provider';
}

export interface KeywordCluster {
  /** First supplied term is retained as the cluster's editable representative. */
  primaryTerm: string;
  terms: KeywordCandidate[];
  normalizedTerms: string[];
  rationale: string;
}

const CONTENT_TYPE_LABELS: Record<PlanningContentType, string> = {
  blog_article: 'blog article',
  merchandise: 'physical merchandise',
  book: 'KDP book',
  ebook: 'eBook',
  digital_download: 'digital download',
  collection_category: 'collection or category',
};

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with',
]);

function normalizeTerm(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function meaningfulTokens(value: string): Set<string> {
  return new Set(
    normalizeTerm(value)
      .split(' ')
      .filter((token) => token.length > 1 && !STOP_WORDS.has(token)),
  );
}

function lexicalSimilarity(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection += 1;
  }
  return intersection / (left.size + right.size - intersection);
}

/**
 * Groups exact duplicates and close lexical variants in stable input order.
 * Similarity is a review aid, not proof that terms share search intent.
 */
export function clusterKeywords(
  candidates: readonly KeywordCandidate[],
  similarityThreshold = 0.5,
): KeywordCluster[] {
  const threshold = Number.isFinite(similarityThreshold)
    ? Math.min(1, Math.max(0, similarityThreshold))
    : 0.5;
  const clusters: Array<{
    primaryTerm: string;
    terms: KeywordCandidate[];
    normalizedTerms: string[];
    tokens: Set<string>;
  }> = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    const term = typeof candidate.term === 'string' ? candidate.term.trim() : '';
    const normalized = normalizeTerm(term);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);

    const tokens = meaningfulTokens(normalized);
    const match = clusters.find((cluster) => {
      if (cluster.normalizedTerms.includes(normalized)) return true;
      if (tokens.size < 2 || cluster.tokens.size < 2) return false;
      const shared = [...tokens].filter((token) => cluster.tokens.has(token)).length;
      return shared >= 2 && lexicalSimilarity(tokens, cluster.tokens) >= threshold;
    });

    if (match) {
      match.terms.push({ ...candidate, term });
      match.normalizedTerms.push(normalized);
    } else {
      clusters.push({
        primaryTerm: term,
        terms: [{ ...candidate, term }],
        normalizedTerms: [normalized],
        tokens,
      });
    }
  }

  return clusters.map(({ primaryTerm, terms, normalizedTerms }) => ({
    primaryTerm,
    terms,
    normalizedTerms,
    rationale: terms.length > 1
      ? 'Grouped by normalized lexical overlap. Confirm shared intent and result-page similarity before targeting these terms together.'
      : 'No sufficiently close lexical match was found. This term remains a separate candidate.',
  }));
}

/**
 * Assesses a content type against a supplied intent hypothesis. Navigational,
 * mixed, and unclear intents require editor review rather than forced matching.
 */
export function assessContentTypeFit(
  intent: PlanningIntent,
  contentType: PlanningContentType,
): ContentTypeFitAssessment {
  const label = CONTENT_TYPE_LABELS[contentType];

  if (intent === 'unclear') {
    return {
      contentType,
      intent,
      fit: 'unclear',
      rationale: `Search intent is unclear, so fit for a ${label} cannot yet be assessed. Gather evidence or review manually.`,
    };
  }

  if (intent === 'mixed' || intent === 'navigational') {
    return {
      contentType,
      intent,
      fit: 'conditional',
      rationale: intent === 'mixed'
        ? `The query has mixed intent signals. A ${label} may fit, but an editor should validate the dominant result format before proceeding.`
        : `Navigational intent depends on the specific destination. Confirm that the ${label} is the intended destination rather than assuming a generic content format.`,
    };
  }

  const fitMatrix: Record<
    Exclude<PlanningIntent, 'mixed' | 'unclear' | 'navigational'>,
    Record<PlanningContentType, ContentTypeFit>
  > = {
    informational: {
      blog_article: 'aligned',
      merchandise: 'misaligned',
      book: 'conditional',
      ebook: 'conditional',
      digital_download: 'conditional',
      collection_category: 'conditional',
    },
    'commercial-investigation': {
      blog_article: 'aligned',
      merchandise: 'aligned',
      book: 'aligned',
      ebook: 'aligned',
      digital_download: 'aligned',
      collection_category: 'aligned',
    },
    transactional: {
      blog_article: 'misaligned',
      merchandise: 'aligned',
      book: 'aligned',
      ebook: 'aligned',
      digital_download: 'aligned',
      collection_category: 'conditional',
    },
  };

  const fit = fitMatrix[intent][contentType];
  const explanations: Record<ContentTypeFit, string> = {
    aligned: `The intent is generally compatible with a ${label}. Confirm the actual audience need and current search results.`,
    conditional: `A ${label} can serve this intent in some contexts, but the page must provide the information or decision support the searcher expects.`,
    misaligned: `This intent is generally a poor match for a ${label}. Consider a more suitable content type or gather evidence that justifies the choice.`,
    unclear: `Fit for a ${label} is not established.`,
  };

  return { contentType, intent, fit, rationale: explanations[fit] };
}
