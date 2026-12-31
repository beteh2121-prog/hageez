import { validateKeywordMetricRecord, type KeywordMetricRecord } from './keyword-evidence';
import {
  validateSearchResultObservation,
  type SearchResultObservation,
} from './search-result-observation';
import {
  validateSearchResultSnapshot,
  type SearchResultSnapshot,
} from './search-result-snapshot';
import { validateSearchContext, type SearchContext } from './search-context';

function normalizeQuery(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en').trim().replace(/\\s+/g, ' ');
}

function validateScopeMatch(
  context: SearchContext,
  record: {
    query?: string;
    locale: string;
    market: string;
    device: 'all' | 'desktop' | 'mobile' | 'tablet';
  },
): string[] {
  const errors: string[] = [];

  if (record.query !== undefined && normalizeQuery(record.query) !== normalizeQuery(context.query)) {
    errors.push('Query does not match the shared search context.');
  }
  if (record.locale.toLowerCase() !== context.locale.toLowerCase()) {
    errors.push('Locale does not match the shared search context.');
  }
  if (record.market.trim().toLowerCase() !== context.market.trim().toLowerCase()) {
    errors.push('Target market does not match the shared search context.');
  }
  // "all" is a scope that permits any concrete capture device; it is not
  // a fourth device observation and must not be written into SERP records.
  if (context.device !== 'all' && record.device !== context.device) {
    errors.push('Device does not match the shared search context.');
  }

  return errors;
}

/**
 * Checks a keyword metric against the shared search scope without changing
 * either record or supplying missing metric values.
 */
export function validateKeywordMetricSearchContext(
  context: SearchContext,
  metric: KeywordMetricRecord,
): string[] {
  return [
    ...validateSearchContext(context).map((error) => `Search context: ${error}`),
    ...validateKeywordMetricRecord(metric).map((error) => `Keyword metric: ${error}`),
    ...validateScopeMatch(context, {
      locale: metric.locale,
      market: metric.market,
      device: metric.device,
    }).map((error) => `Keyword metric: ${error}`),
  ];
}

/**
 * Checks a manual/provider SERP observation against the shared search scope.
 * An "all devices" context accepts any explicitly recorded device.
 */
export function validateSearchResultObservationSearchContext(
  context: SearchContext,
  observation: SearchResultObservation,
): string[] {
  return [
    ...validateSearchContext(context).map((error) => `Search context: ${error}`),
    ...validateSearchResultObservation(observation).map((error) => `SERP observation: ${error}`),
    ...validateScopeMatch(context, observation).map((error) => `SERP observation: ${error}`),
  ];
}

/**
 * Checks a SERP snapshot against the shared search scope. Snapshot and
 * observation validation remain owned by the existing snapshot contract.
 */
export function validateSearchResultSnapshotSearchContext(
  context: SearchContext,
  snapshot: SearchResultSnapshot,
): string[] {
  return [
    ...validateSearchContext(context).map((error) => `Search context: ${error}`),
    ...validateSearchResultSnapshot(snapshot).map((error) => `SERP snapshot: ${error}`),
    ...validateScopeMatch(context, snapshot).map((error) => `SERP snapshot: ${error}`),
  ];
}
