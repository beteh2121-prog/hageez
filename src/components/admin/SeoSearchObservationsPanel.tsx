'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import {
  validateSearchResultObservationSearchContext,
} from '@/lib/seo/search-evidence-context';
import type { SearchContext } from '@/lib/seo/search-context';
import type {
  SearchResultObservation,
  SearchResultType,
} from '@/lib/seo/search-result-observation';

type StoredObservation = {
  id: string;
  project_id: string;
  query: string;
  locale: string;
  market: string;
  device: 'desktop' | 'mobile' | 'tablet';
  observed_at: string;
  source_type: 'editor_entered' | 'provider_result';
  provider_name: string | null;
  position: number;
  result_type: SearchResultType;
  title: string;
  result_url: string | null;
  domain: string | null;
  snippet: string | null;
  verification_status: 'unverified' | 'verified' | 'rejected';
  verified_by: string | null;
  editorial_note: string | null;
};

const RESULT_TYPES: Array<{ value: SearchResultType; label: string }> = [
  { value: 'organic', label: 'Organic result' },
  { value: 'sponsored', label: 'Sponsored result' },
  { value: 'local', label: 'Local result' },
  { value: 'video', label: 'Video' },
  { value: 'image', label: 'Image' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'featured-snippet', label: 'Featured snippet' },
  { value: 'people-also-ask', label: 'People also ask' },
  { value: 'knowledge-panel', label: 'Knowledge panel' },
  { value: 'other', label: 'Other' },
];

const INPUT_CLASS = 'mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal';

export default function SeoSearchObservationsPanel({
  projectId,
  context,
  contextReady,
  contextErrors,
}: {
  projectId: string;
  context: SearchContext;
  contextReady: boolean;
  contextErrors: string[];
}) {
  const [supabase] = useState(() => createClient());
  const [observations, setObservations] = useState<StoredObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [device, setDevice] = useState<'desktop' | 'mobile' | 'tablet' | ''>(
    context.device === 'all' ? '' : context.device,
  );
  const [sourceType, setSourceType] = useState<'editor-entered' | 'provider-result'>('editor-entered');
  const [providerName, setProviderName] = useState('');
  const [position, setPosition] = useState('1');
  const [resultType, setResultType] = useState<SearchResultType>('organic');
  const [title, setTitle] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [domain, setDomain] = useState('');
  const [snippet, setSnippet] = useState('');

  const loadObservations = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('seo_search_result_observations')
      .select('id,project_id,query,locale,market,device,observed_at,source_type,provider_name,position,result_type,title,result_url,domain,snippet,verification_status,verified_by,editorial_note')
      .eq('project_id', projectId)
      .order('observed_at', { ascending: false })
      .order('id', { ascending: false });

    if (error) {
      setObservations([]);
      toast.error('Could not load SERP observations. The reviewed schema artifact is not installed in a persistent project yet.');
    } else {
      setObservations((data ?? []) as StoredObservation[]);
    }
    setLoading(false);
  }, [projectId, supabase]);

  useEffect(() => {
    void loadObservations();
  }, [loadObservations]);

  useEffect(() => {
    setDevice(context.device === 'all' ? '' : context.device);
    setSourceType('editor-entered');
    setProviderName('');
    setPosition('1');
    setResultType('organic');
    setTitle('');
    setResultUrl('');
    setDomain('');
    setSnippet('');
  }, [context.device, projectId]);

  async function addObservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!device) {
      toast.error('Choose the device used for this observation.');
      return;
    }
    if (!contextReady) {
      toast.error('Complete the saved project search scope before recording an observation.');
      return;
    }

    const record: SearchResultObservation = {
      query: context.query,
      locale: context.locale,
      market: context.market,
      device,
      observedAt: new Date().toISOString(),
      sourceType,
      providerName: sourceType === 'provider-result' ? providerName.trim() : null,
      position: Number(position),
      resultType,
      title: title.trim(),
      resultUrl: resultUrl.trim() || null,
      domain: domain.trim() || null,
      snippet: snippet.trim() || null,
      verificationStatus: 'unverified',
    };
    const errors = validateSearchResultObservationSearchContext(context, record);
    if (errors.length) {
      toast.error(errors[0]);
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from('seo_search_result_observations')
      .insert({
        project_id: projectId,
        query: record.query,
        locale: record.locale,
        market: record.market,
        device: record.device,
        observed_at: record.observedAt,
        source_type: record.sourceType === 'provider-result' ? 'provider_result' : 'editor_entered',
        provider_name: record.providerName,
        position: record.position,
        result_type: record.resultType,
        title: record.title,
        result_url: record.resultUrl,
        domain: record.domain,
        snippet: record.snippet,
        verification_status: 'unverified',
      })
      .select('id,project_id,query,locale,market,device,observed_at,source_type,provider_name,position,result_type,title,result_url,domain,snippet,verification_status,verified_by,editorial_note')
      .single();

    if (error) {
      toast.error(error.message || 'Could not save the SERP observation.');
    } else if (data) {
      setObservations((current) => [data as StoredObservation, ...current]);
      setPosition('1');
      setProviderName('');
      setTitle('');
      setResultUrl('');
      setDomain('');
      setSnippet('');
      toast.success('SERP observation saved as unverified evidence.');
    }
    setSaving(false);
  }

  async function reviewObservation(item: StoredObservation, status: 'verified' | 'rejected') {
    setReviewingId(item.id);
    const userResult = status === 'verified' ? await supabase.auth.getUser() : null;
    if (status === 'verified' && !userResult?.data.user?.id) {
      toast.error('A signed-in editor is required to verify this observation.');
      setReviewingId(null);
      return;
    }
    const { data, error } = await supabase
      .from('seo_search_result_observations')
      .update({
        verification_status: status,
        verified_by: status === 'verified' ? userResult?.data.user?.id : null,
      })
      .eq('id', item.id)
      .eq('project_id', projectId)
      .select('id,project_id,query,locale,market,device,observed_at,source_type,provider_name,position,result_type,title,result_url,domain,snippet,verification_status,verified_by,editorial_note')
      .single();

    if (error) {
      toast.error(error.message || 'Could not update observation review status.');
    } else if (data) {
      setObservations((current) => current.map((entry) => entry.id === item.id ? data as StoredObservation : entry));
      toast.success(status === 'verified' ? 'Observation marked editor-verified.' : 'Observation marked rejected.');
    }
    setReviewingId(null);
  }

  return (
    <section aria-labelledby="serp-observations-heading" className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id="serp-observations-heading" className="font-serif text-lg text-brown">SERP observations</h3>
        <span className="text-xs text-charcoal/45">{observations.length} saved</span>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-charcoal/55">
        Record results you observed manually or copied from a named provider. HaGeez does not fetch Google results, scrape pages, or infer rankings. Every observation keeps its own query, locale, market, device and timestamp.
      </p>
      {!contextReady && (
        <div className="mb-3 rounded-brand border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-950">Complete the saved search scope first</p>
          <ul className="mt-1 list-disc pl-4 text-xs text-amber-900">
            {contextErrors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      )}
      <form onSubmit={addObservation} className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-charcoal/65">
          Search query
          <input readOnly value={context.query} className={INPUT_CLASS + ' bg-cream/50'} />
        </label>
        <label className="text-xs text-charcoal/65">
          Capture device *
          <select required value={device} onChange={(event) => setDevice(event.target.value as 'desktop' | 'mobile' | 'tablet')} className={INPUT_CLASS}>
            <option value="" disabled>Select observed device</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="tablet">Tablet</option>
          </select>
        </label>
        <label className="text-xs text-charcoal/65">
          Source type *
          <select value={sourceType} onChange={(event) => setSourceType(event.target.value as typeof sourceType)} className={INPUT_CLASS}>
            <option value="editor-entered">Editor entered</option>
            <option value="provider-result">Provider result</option>
          </select>
        </label>
        {sourceType === 'provider-result' && (
          <label className="text-xs text-charcoal/65">
            Provider name *
            <input required maxLength={120} value={providerName} onChange={(event) => setProviderName(event.target.value)} className={INPUT_CLASS} placeholder="Name the search data provider" />
          </label>
        )}
        <label className="text-xs text-charcoal/65">
          Observed position *
          <input required type="number" min={1} max={100} step={1} value={position} onChange={(event) => setPosition(event.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="text-xs text-charcoal/65">
          Result type *
          <select value={resultType} onChange={(event) => setResultType(event.target.value as SearchResultType)} className={INPUT_CLASS}>
            {RESULT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-charcoal/65 sm:col-span-2">
          Result title *
          <input required maxLength={300} value={title} onChange={(event) => setTitle(event.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="text-xs text-charcoal/65 sm:col-span-2">
          Result URL (optional)
          <input type="url" maxLength={2048} value={resultUrl} onChange={(event) => setResultUrl(event.target.value)} className={INPUT_CLASS} placeholder="https://example.com/page" />
        </label>
        <label className="text-xs text-charcoal/65">
          Domain (optional)
          <input maxLength={253} value={domain} onChange={(event) => setDomain(event.target.value)} className={INPUT_CLASS} placeholder="example.com" />
        </label>
        <label className="text-xs text-charcoal/65">
          Short excerpt (optional)
          <input maxLength={500} value={snippet} onChange={(event) => setSnippet(event.target.value)} className={INPUT_CLASS} placeholder="Up to 500 characters" />
        </label>
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-charcoal/45">Capture timestamp is recorded automatically in UTC. New records always start unverified.</p>
          <button type="submit" disabled={saving || !contextReady || !title.trim() || !device} className="btn-secondary text-sm disabled:opacity-50">
            {saving ? 'Saving observation…' : 'Save observation'}
          </button>
        </div>
      </form>

      <div className="mt-4 border-t border-gold/10 pt-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-brown">Saved observations</h4>
        {loading ? <p className="mt-2 text-xs text-charcoal/45">Loading observations…</p> : observations.length === 0 ? (
          <p className="mt-2 text-xs text-charcoal/45">No SERP observations have been recorded for this project.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {observations.map((item) => (
              <li key={item.id} className="rounded-brand border border-gold/15 bg-cream/25 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-brown">{item.position}. {item.title}</p>
                    <p className="mt-1 break-all text-xs text-charcoal/55">{item.domain || item.result_url || 'No URL/domain recorded'}</p>
                  </div>
                  <span className="rounded-full bg-white px-2 py-1 text-[10px] capitalize text-charcoal/65">{item.verification_status}</span>
                </div>
                <p className="mt-2 break-words text-[11px] text-charcoal/50">
                  Query: {item.query} · Market: {item.market} · Locale: {item.locale}
                </p>
                <p className="mt-1 text-[11px] text-charcoal/50">
                  {item.result_type.replaceAll('-', ' ')} · {item.device} · {item.source_type === 'provider_result' ? item.provider_name : 'Editor entered'} · {new Date(item.observed_at).toLocaleString()}
                </p>
                {item.snippet && <p className="mt-1 text-xs leading-relaxed text-charcoal/65">{item.snippet}</p>}
                {item.verification_status === 'unverified' && (
                  <div className="mt-2 flex gap-3">
                    <button type="button" disabled={reviewingId === item.id} onClick={() => void reviewObservation(item, 'verified')} className="text-xs text-green-800 underline disabled:opacity-50">Verify</button>
                    <button type="button" disabled={reviewingId === item.id} onClick={() => void reviewObservation(item, 'rejected')} className="text-xs text-red-700 underline disabled:opacity-50">Reject</button>
                  </div>
                )}
                {item.verification_status === 'verified' && item.verified_by && (
                  <p className="mt-1 text-[10px] text-charcoal/40">Verified by editor account {item.verified_by.slice(0, 8)}…</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
