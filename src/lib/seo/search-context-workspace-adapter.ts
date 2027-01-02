import {
  validateSearchContext,
  type SearchContext,
} from './search-context';
import type { PlanningContentType } from './keyword-planning';

export interface ResearchProjectSearchContextSource {
  topic: string;
  primaryKeyword?: string | null;
  locale: string;
  language: string;
  targetMarket: string | null;
  device: 'all' | 'desktop' | 'mobile' | 'tablet';
  contentType: PlanningContentType;
}

export interface ResearchProjectSearchContextAssessment {
  context: SearchContext;
  ready: boolean;
  errors: string[];
}

/**
 * Adapts only durable project fields to the shared search contract.
 *
 * Market is taken only from the saved project field. NULL remains unknown;
 * never infer market from locale, language, audience or the user's location.
 */
export function assessResearchProjectSearchContext(
  project: ResearchProjectSearchContextSource,
): ResearchProjectSearchContextAssessment {
  const primaryKeyword = typeof project.primaryKeyword === 'string'
    ? project.primaryKeyword.trim()
    : '';
  const topic = typeof project.topic === 'string' ? project.topic.trim() : '';
  const context: SearchContext = {
    query: primaryKeyword || topic,
    locale: project.locale,
    language: project.language,
    market: typeof project.targetMarket === 'string' ? project.targetMarket.trim() : '',
    device: project.device,
    contentType: project.contentType,
  };
  const errors = validateSearchContext(context);

  return {
    context,
    ready: errors.length === 0,
    errors,
  };
}
