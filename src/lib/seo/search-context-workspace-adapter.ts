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
  device: 'all' | 'desktop' | 'mobile';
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
 * Target market is deliberately left empty: the current research-project
 * schema does not persist it. Do not infer market from locale or audience,
 * and do not treat this incomplete context as eligible for evidence checks.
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
    market: '',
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
