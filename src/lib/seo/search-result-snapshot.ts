import {
  validateSearchResultObservation,
  type SearchResultDevice,
  type SearchResultObservation,
} from './search-result-observation';

export interface SearchResultSnapshot {
  id: string;
  query: string;
  locale: string;
  market: string;
  device: SearchResultDevice;
  capturedAt: string;
  observations: readonly SearchResultObservation[];
}

export interface SnapshotObservationReference {
  observationIndex: number;
  position: number;
  resultType: SearchResultObservation['resultType'];
  title: string;
  resultUrl: string | null;
  domain: string | null;
  sourceType: SearchResultObservation['sourceType'];
  providerName: string | null;
  verificationStatus: SearchResultObservation['verificationStatus'];
}

export interface SearchResultSnapshotSummary {
  snapshotId: string;
  query: string;
  locale: string;
  market: string;
  device: SearchResultDevice;
  capturedAt: string;
  observationCount: number;
  verificationCounts: {
    verified: number;
    unverified: number;
    rejected: number;
  };
  resultTypeCounts: Partial<Record<SearchResultObservation['resultType'], number>>;
  observations: SnapshotObservationReference[];
  validationErrors: string[];
  limitations: string[];
}

export interface SearchResultSnapshotComparison {
  comparable: boolean;
  reasons: string[];
  previousSnapshotId: string;
  currentSnapshotId: string;
  newlyObserved: SnapshotObservationReference[];
  notObservedInCurrent: SnapshotObservationReference[];
  matched: Array<{
    previous: SnapshotObservationReference;
    current: SnapshotObservationReference;
    observedPositionDelta: number;
  }>;
  limitations: string[];
}

const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function normalizeQuery(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en').trim().replace(/\s+/g, ' ');
}

function isValidTimestamp(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || !Number.isFinite(Date.parse(value))) {
    return false;
  }
  const datePart = value.slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === datePart;
}

function sourceContext(snapshot: SearchResultSnapshot): string[] {
  const counts = new Map<string, number>();
  for (const item of snapshot.observations) {
    const key = `${item.sourceType}:${item.providerName?.trim().toLocaleLowerCase('en') ?? ''}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].map(([key, count]) => `${key}:${count}`).sort();
}

function resultIdentity(item: SearchResultObservation): string {
  if (item.resultUrl) {
    try {
      const url = new URL(item.resultUrl);
      url.hash = '';
      if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
      return `url:${url.toString()}`;
    } catch {
      // Validation reports malformed URLs; the title/domain fallback remains deterministic.
    }
  }
  return `text:${(item.domain ?? '').trim().toLocaleLowerCase('en')}:${normalizeQuery(item.title)}:${item.resultType}`;
}

function toReference(
  item: SearchResultObservation,
  observationIndex: number,
): SnapshotObservationReference {
  return {
    observationIndex,
    position: item.position,
    resultType: item.resultType,
    title: item.title,
    resultUrl: item.resultUrl ?? null,
    domain: item.domain ?? null,
    sourceType: item.sourceType,
    providerName: item.providerName ?? null,
    verificationStatus: item.verificationStatus,
  };
}

/**
 * Validates that observations belong to one explicitly scoped capture.
 * The timestamp tolerance is configurable and defaults to 15 minutes.
 */
export function validateSearchResultSnapshot(
  snapshot: SearchResultSnapshot,
  maxObservationAgeMs = 15 * 60 * 1000,
): string[] {
  const errors: string[] = [];
  if (!snapshot.id.trim() || snapshot.id.trim().length > 120) {
    errors.push('Snapshot ID must contain 1–120 characters.');
  }
  if (!snapshot.query.trim() || snapshot.query.trim().length > 500) {
    errors.push('Snapshot query must contain 1–500 characters.');
  }
  if (!LOCALE_PATTERN.test(snapshot.locale)) {
    errors.push('Snapshot locale must be a valid-looking BCP-47 language tag.');
  }
  if (!snapshot.market.trim()) errors.push('Snapshot market is required.');
  if (!['desktop', 'mobile', 'tablet'].includes(snapshot.device)) {
    errors.push('Snapshot device is not supported.');
  }
  if (!isValidTimestamp(snapshot.capturedAt)) {
    errors.push('Snapshot captured-at must be a valid ISO timestamp.');
  }
  if (!Number.isFinite(maxObservationAgeMs) || maxObservationAgeMs < 0) {
    errors.push('Maximum observation age must be a finite non-negative duration.');
  }
  if (snapshot.observations.length === 0 || snapshot.observations.length > 100) {
    errors.push('Snapshot must contain 1–100 observations.');
  }

  const capturedAt = Date.parse(snapshot.capturedAt);
  snapshot.observations.forEach((observation, index) => {
    for (const message of validateSearchResultObservation(observation)) {
      errors.push(`Observation ${index + 1}: ${message}`);
    }
    if (normalizeQuery(observation.query) !== normalizeQuery(snapshot.query)) {
      errors.push(`Observation ${index + 1}: query does not match the snapshot.`);
    }
    if (observation.locale.toLocaleLowerCase('en') !== snapshot.locale.toLocaleLowerCase('en')) {
      errors.push(`Observation ${index + 1}: locale does not match the snapshot.`);
    }
    if (observation.market.trim().toLocaleUpperCase('en') !== snapshot.market.trim().toLocaleUpperCase('en')) {
      errors.push(`Observation ${index + 1}: market does not match the snapshot.`);
    }
    if (observation.device !== snapshot.device) {
      errors.push(`Observation ${index + 1}: device does not match the snapshot.`);
    }
    if (Number.isFinite(capturedAt) && isValidTimestamp(observation.observedAt)
      && Math.abs(Date.parse(observation.observedAt) - capturedAt) > maxObservationAgeMs) {
      errors.push(`Observation ${index + 1}: timestamp falls outside the snapshot capture window.`);
    }
  });

  return errors;
}

export function summarizeSearchResultSnapshot(
  snapshot: SearchResultSnapshot,
): SearchResultSnapshotSummary {
  const verificationCounts = { verified: 0, unverified: 0, rejected: 0 };
  const resultTypeCounts: SearchResultSnapshotSummary['resultTypeCounts'] = {};
  const observations = snapshot.observations.map((item, index) => {
    verificationCounts[item.verificationStatus] += 1;
    resultTypeCounts[item.resultType] = (resultTypeCounts[item.resultType] ?? 0) + 1;
    return toReference(item, index);
  });

  return {
    snapshotId: snapshot.id,
    query: snapshot.query,
    locale: snapshot.locale,
    market: snapshot.market,
    device: snapshot.device,
    capturedAt: snapshot.capturedAt,
    observationCount: observations.length,
    verificationCounts,
    resultTypeCounts,
    observations,
    validationErrors: validateSearchResultSnapshot(snapshot),
    limitations: [
      'This summary describes supplied observations only; it is not a complete or representative search-results sample.',
      'Unverified and rejected observations remain visible and are not treated as confirmed evidence.',
      'Observed positions do not establish ranking movement, traffic, search demand or causal SEO impact.',
    ],
  };
}

/**
 * Compares two validated captures only when query, locale, market, device and
 * source/provider context match. Differences describe observation presence,
 * not proof that a result entered or left a live search index.
 */
export function compareSearchResultSnapshots(
  previous: SearchResultSnapshot,
  current: SearchResultSnapshot,
): SearchResultSnapshotComparison {
  const reasons: string[] = [];
  for (const error of validateSearchResultSnapshot(previous)) {
    reasons.push(`Previous snapshot: ${error}`);
  }
  for (const error of validateSearchResultSnapshot(current)) {
    reasons.push(`Current snapshot: ${error}`);
  }
  if (normalizeQuery(previous.query) !== normalizeQuery(current.query)) {
    reasons.push('Queries do not match.');
  }
  if (previous.locale.toLocaleLowerCase('en') !== current.locale.toLocaleLowerCase('en')) {
    reasons.push('Locales do not match.');
  }
  if (previous.market.trim().toLocaleUpperCase('en') !== current.market.trim().toLocaleUpperCase('en')) {
    reasons.push('Markets do not match.');
  }
  if (previous.device !== current.device) reasons.push('Devices do not match.');
  if (JSON.stringify(sourceContext(previous)) !== JSON.stringify(sourceContext(current))) {
    reasons.push('Source/provider contexts do not match.');
  }
  if (previous.id === current.id) reasons.push('Snapshot IDs must be different.');
  if (Date.parse(current.capturedAt) <= Date.parse(previous.capturedAt)) {
    reasons.push('Current snapshot must be captured after the previous snapshot.');
  }

  const comparable = reasons.length === 0;
  const empty: SearchResultSnapshotComparison = {
    comparable,
    reasons,
    previousSnapshotId: previous.id,
    currentSnapshotId: current.id,
    newlyObserved: [],
    notObservedInCurrent: [],
    matched: [],
    limitations: [
      'A result absent from one supplied snapshot is not proof that it was removed from a search engine.',
      'Position differences are descriptive observations only; they do not establish ranking movement or its cause.',
      'Comparisons inherit the coverage, freshness and verification limitations of both input snapshots.',
    ],
  };
  if (!comparable) return empty;

  const previousRefs = previous.observations.map(toReference);
  const currentRefs = current.observations.map(toReference);
  const previousByIdentity = new Map<string, SnapshotObservationReference[]>();
  const currentByIdentity = new Map<string, SnapshotObservationReference[]>();

  previous.observations.forEach((item, index) => {
    const key = resultIdentity(item);
    previousByIdentity.set(key, [...(previousByIdentity.get(key) ?? []), previousRefs[index]!]);
  });
  current.observations.forEach((item, index) => {
    const key = resultIdentity(item);
    currentByIdentity.set(key, [...(currentByIdentity.get(key) ?? []), currentRefs[index]!]);
  });

  const newlyObserved: SnapshotObservationReference[] = [];
  const notObservedInCurrent: SnapshotObservationReference[] = [];
  const matched: SearchResultSnapshotComparison['matched'] = [];

  for (const [key, previousItems] of previousByIdentity) {
    const currentItems = [...(currentByIdentity.get(key) ?? [])];
    previousItems.forEach((previousItem) => {
      const currentItem = currentItems.shift();
      if (!currentItem) {
        notObservedInCurrent.push(previousItem);
      } else {
        matched.push({
          previous: previousItem,
          current: currentItem,
          observedPositionDelta: currentItem.position - previousItem.position,
        });
      }
    });
  }
  for (const [key, currentItems] of currentByIdentity) {
    const unmatchedPreviousCount = previousByIdentity.get(key)?.length ?? 0;
    const matchedCount = Math.min(unmatchedPreviousCount, currentItems.length);
    newlyObserved.push(...currentItems.slice(matchedCount));
  }

  return {
    ...empty,
    newlyObserved,
    notObservedInCurrent,
    matched,
  };
}
