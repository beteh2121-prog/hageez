/**
 * Provider-neutral search-intent heuristics.
 *
 * This module deliberately does not claim to represent live SERP evidence.
 * It is deterministic, dependency-free and suitable for manual-first workflows.
 * Unsupported locales and queries without clear signals remain explicitly unclear.
 */

export type SearchIntent =
  | 'informational'
  | 'navigational'
  | 'commercial-investigation'
  | 'transactional'
  | 'mixed'
  | 'unclear';

export type IntentConfidence = 'high' | 'moderate' | 'low' | 'none';

export interface SearchIntentInput {
  query: string;
  /** BCP-47 locale. The initial heuristic vocabulary supports English only. */
  locale?: string;
  /** Optional known brand/site name supplied by the editor, never inferred. */
  brandName?: string | null;
}

export interface IntentSignal {
  intent: Exclude<SearchIntent, 'mixed' | 'unclear'>;
  phrase: string;
  weight: number;
}

export interface SearchIntentAnalysis {
  query: string;
  normalizedQuery: string;
  locale: string;
  primaryIntent: SearchIntent;
  secondaryIntent: Exclude<SearchIntent, 'mixed' | 'unclear'> | null;
  confidence: IntentConfidence;
  signals: IntentSignal[];
  explanation: string;
  limitations: string[];
}

const SIGNALS: ReadonlyArray<{
  intent: IntentSignal['intent'];
  phrases: readonly string[];
  weight: number;
}> = [
  {
    intent: 'informational',
    phrases: [
      'how to', 'what is', 'what are', 'why', 'when', 'where', 'who is',
      'meaning of', 'definition of', 'history of', 'guide to', 'tutorial',
      'explained', 'examples of', 'benefits of',
    ],
    weight: 2,
  },
  {
    intent: 'commercial-investigation',
    phrases: [
      'best', 'top', 'review', 'reviews', 'compare', 'comparison', 'versus',
      'vs', 'alternative', 'alternatives', 'pros and cons', 'worth it',
    ],
    weight: 2,
  },
  {
    intent: 'transactional',
    phrases: [
      'buy', 'purchase', 'order', 'shop', 'for sale', 'checkout', 'discount',
      'coupon', 'promo code', 'price', 'pricing', 'cheap', 'book now',
    ],
    weight: 2,
  },
  {
    intent: 'navigational',
    phrases: [
      'official website', 'website', 'login', 'sign in', 'contact',
      'customer service', 'address', 'opening hours',
    ],
    weight: 2,
  },
];

const INTENT_ORDER: readonly IntentSignal['intent'][] = [
  'informational',
  'navigational',
  'commercial-investigation',
  'transactional',
];

function normalizePhrase(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function containsPhrase(query: string, phrase: string): boolean {
  return (` ${query} `).includes(` ${normalizePhrase(phrase)} `);
}

function confidenceFor(top: number, gap: number): IntentConfidence {
  if (top >= 4 && gap >= 2) return 'high';
  if (top >= 2 && gap >= 1) return 'moderate';
  if (top > 0) return 'low';
  return 'none';
}

/**
 * Classifies explicit query-language signals only. It does not estimate search
 * volume, ranking difficulty, live result composition or actual user behavior.
 */
export function analyzeSearchIntent(input: SearchIntentInput): SearchIntentAnalysis {
  const query = typeof input.query === 'string' ? input.query.trim() : '';
  const normalizedQuery = normalizePhrase(query);
  const locale = (input.locale?.trim() || 'en').replace('_', '-');
  const language = locale.toLowerCase().split('-')[0] ?? 'en';
  const limitations = [
    'Heuristic classification is a starting hypothesis, not a measured SERP result.',
    'No search-volume, keyword-difficulty, ranking or traffic metrics are inferred.',
    'An editor should confirm intent against current results and audience context.',
  ];

  if (!normalizedQuery) {
    return {
      query,
      normalizedQuery,
      locale,
      primaryIntent: 'unclear',
      secondaryIntent: null,
      confidence: 'none',
      signals: [],
      explanation: 'Enter a search query before intent can be assessed.',
      limitations,
    };
  }

  if (language !== 'en') {
    return {
      query,
      normalizedQuery,
      locale,
      primaryIntent: 'unclear',
      secondaryIntent: null,
      confidence: 'none',
      signals: [],
      explanation: `The initial intent vocabulary does not yet support locale "${locale}". Add locale-specific rules or review manually.`,
      limitations,
    };
  }

  const scores = new Map<IntentSignal['intent'], number>(
    INTENT_ORDER.map((intent) => [intent, 0] as const),
  );
  const signals: IntentSignal[] = [];

  for (const rule of SIGNALS) {
    for (const phrase of rule.phrases) {
      if (containsPhrase(normalizedQuery, phrase)) {
        scores.set(rule.intent, (scores.get(rule.intent) ?? 0) + rule.weight);
        signals.push({ intent: rule.intent, phrase, weight: rule.weight });
      }
    }
  }

  const suppliedBrand = input.brandName?.trim();
  if (suppliedBrand) {
    const brand = normalizePhrase(suppliedBrand);
    if (brand && containsPhrase(normalizedQuery, brand)) {
      scores.set('navigational', (scores.get('navigational') ?? 0) + 3);
      signals.push({ intent: 'navigational', phrase: suppliedBrand, weight: 3 });
    }
  }

  const ranked = INTENT_ORDER
    .map((intent) => ({ intent, score: scores.get(intent) ?? 0 }))
    .sort((a, b) => b.score - a.score || INTENT_ORDER.indexOf(a.intent) - INTENT_ORDER.indexOf(b.intent));
  const first = ranked[0]!;
  const second = ranked[1]!;
  const hasSignals = first.score > 0;
  const closeCompetition = second.score > 0 && first.score - second.score <= 1;
  const primaryIntent: SearchIntent = !hasSignals
    ? 'unclear'
    : closeCompetition
      ? 'mixed'
      : first.intent;
  const confidence = confidenceFor(first.score, first.score - second.score);
  const selectedPrimary = primaryIntent === 'mixed' ? 'mixed' : primaryIntent;
  const explanation = !hasSignals
    ? 'No supported intent modifier was detected. Treat the intent as unclear rather than guessing.'
    : primaryIntent === 'mixed'
      ? `The query contains signals for both ${first.intent} and ${second.intent}; review the current search results before choosing a single target.`
      : `The query contains language commonly associated with ${first.intent} intent. This is a heuristic hypothesis, not a live SERP observation.`;

  return {
    query,
    normalizedQuery,
    locale,
    primaryIntent: selectedPrimary,
    secondaryIntent: hasSignals && second.score > 0 ? second.intent : null,
    confidence,
    signals,
    explanation,
    limitations,
  };
}
