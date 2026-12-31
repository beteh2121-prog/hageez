'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { validateKeywordMetricSearchContext } from '@/lib/seo/search-evidence-context';
import type { SearchContext } from '@/lib/seo/search-context';
import type { KeywordMetricRecord, KeywordMetricStatus, KeywordMetricType } from '@/lib/seo/keyword-evidence';

type EvidenceSource = { id: string; title: string | null; url: string; publisher: string | null };
type StoredMetric = {
  id: string; project_id: string; keyword: string; metric_type: KeywordMetricType;
  value: number | null; unit: string;
  status: 'observed' | 'provider_reported' | 'estimated' | 'unavailable';
  captured_at: string; locale: string; market: string;
  device: 'all' | 'desktop' | 'mobile' | 'tablet';
  evidence_source_id: string | null; evidence_source_url: string | null;
  evidence_source_title: string | null; evidence_source_publisher: string | null;
  evidence_source_captured_at: string | null;
  provider_name: string | null; methodology: string | null; notes: string | null;
};

const METRIC_TYPES: Array<{ value: KeywordMetricType; label: string }> = [
  { value: 'search_volume', label: 'Search volume' },
  { value: 'keyword_difficulty', label: 'Keyword difficulty' },
  { value: 'cpc', label: 'Cost per click (CPC)' },
  { value: 'competition', label: 'Competition' },
  { value: 'impressions', label: 'Impressions' },
  { value: 'clicks', label: 'Clicks' },
];
const INPUT_CLASS = 'mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal';

function metricStatusLabel(status: StoredMetric['status']): string {
  return status === 'provider_reported' ? 'provider reported' : status;
}

export default function SeoKeywordMetricsPanel({
  projectId, context, contextReady, contextErrors, sources,
}: {
  projectId: string;
  context: SearchContext;
  contextReady: boolean;
  contextErrors: string[];
  sources: EvidenceSource[];
}) {
  const [supabase] = useState(() => createClient());
  const [metrics, setMetrics] = useState<StoredMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState(context.query);
  const [metricType, setMetricType] = useState<KeywordMetricType>('search_volume');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');
  const [status, setStatus] = useState<KeywordMetricStatus>('unavailable');
  const [device, setDevice] = useState<'all' | 'desktop' | 'mobile' | 'tablet' | ''>(
    context.device === 'all' ? '' : context.device,
  );
  const [evidenceSourceId, setEvidenceSourceId] = useState('');
  const [providerName, setProviderName] = useState('');
  const [methodology, setMethodology] = useState('');
  const [notes, setNotes] = useState('');

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('seo_keyword_metrics')
      .select('id,project_id,keyword,metric_type,value,unit,status,captured_at,locale,market,device,evidence_source_id,evidence_source_url,evidence_source_title,evidence_source_publisher,evidence_source_captured_at,provider_name,methodology,notes')
      .eq('project_id', projectId)
      .order('captured_at', { ascending: false })
      .order('id', { ascending: false });
    if (error) {
      setMetrics([]);
      toast.error('Could not load saved keyword metrics. The reviewed schema artifact is not installed in a persistent project yet.');
    } else {
      setMetrics((data ?? []) as StoredMetric[]);
    }
    setLoading(false);
  }, [projectId, supabase]);

  useEffect(() => { void loadMetrics(); }, [loadMetrics]);

  useEffect(() => {
    setKeyword(context.query);
    setMetricType('search_volume');
    setValue('');
    setUnit('');
    setStatus('unavailable');
    setDevice(context.device === 'all' ? '' : context.device);
    setEvidenceSourceId('');
    setProviderName('');
    setMethodology('');
    setNotes('');
  }, [context.query, context.device, projectId]);

  async function addMetric(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!device) {
      toast.error('Choose the device scope reported by the metric source.');
      return;
    }
    if (!contextReady) {
      toast.error('Complete the saved project search scope before recording a metric.');
      return;
    }

    const parsedValue = status === 'unavailable' ? null : Number(value);
    const record: KeywordMetricRecord = {
      keyword: keyword.trim(),
      metricType,
      value: parsedValue,
      unit: unit.trim(),
      status,
      capturedAt: new Date().toISOString(),
      locale: context.locale,
      market: context.market,
      device,
      evidenceRef: status === 'unavailable' ? null : evidenceSourceId,
      providerName: status === 'provider-reported' ? providerName.trim() : null,
      methodology: status === 'estimated' ? methodology.trim() : null,
      notes: notes.trim() || null,
    };
    const errors = validateKeywordMetricSearchContext(context, record);
    if (errors.length) {
      toast.error(errors[0]);
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from('seo_keyword_metrics')
      .insert({
        project_id: projectId,
        keyword: record.keyword,
        metric_type: record.metricType,
        value: record.value,
        unit: record.unit,
        status: record.status === 'provider-reported' ? 'provider_reported' : record.status,
        locale: record.locale,
        market: record.market,
        device: record.device,
        evidence_source_id: record.evidenceRef || null,
        provider_name: record.providerName,
        methodology: record.methodology,
        notes: record.notes,
      })
      .select('id,project_id,keyword,metric_type,value,unit,status,captured_at,locale,market,device,evidence_source_id,evidence_source_url,evidence_source_title,evidence_source_publisher,evidence_source_captured_at,provider_name,methodology,notes')
      .single();

    if (error) {
      toast.error(error.message || 'Could not save the keyword metric.');
    } else if (data) {
      setMetrics((current) => [data as StoredMetric, ...current.filter((item) => item.id !== data.id)]);
      setValue('');
      setEvidenceSourceId('');
      setProviderName('');
      setMethodology('');
      setNotes('');
      toast.success('Keyword metric saved with its source and search scope.');
    }
    setSaving(false);
  }

  return (
    <section aria-labelledby="keyword-metrics-heading" className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id="keyword-metrics-heading" className="font-serif text-lg text-brown">Keyword metrics</h3>
        <span className="text-xs text-charcoal/45">{metrics.length} saved</span>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-charcoal/55">
        Save a measured, provider-reported, transparently estimated or unavailable value. HaGeez does not invent search volume or difficulty scores. Every available value requires a saved source reference and keeps its market/device scope.
      </p>
      {!contextReady && (
        <div className="mb-3 rounded-brand border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-950">Complete the saved search scope first</p>
          <ul className="mt-1 list-disc pl-4 text-xs text-amber-900">
            {contextErrors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      )}
      <form onSubmit={addMetric} className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-charcoal/65 sm:col-span-2">
          Keyword *
          <input required maxLength={200} value={keyword} onChange={(event) => setKeyword(event.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="text-xs text-charcoal/65">
          Metric *
          <select value={metricType} onChange={(event) => { setMetricType(event.target.value as KeywordMetricType); setUnit(''); }} className={INPUT_CLASS}>
            {METRIC_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-charcoal/65">
          Value status *
          <select value={status} onChange={(event) => setStatus(event.target.value as KeywordMetricStatus)} className={INPUT_CLASS}>
            <option value="unavailable">Unavailable (no value)</option>
            <option value="observed">Observed</option>
            <option value="provider-reported">Provider reported</option>
            <option value="estimated">Estimated (method disclosed)</option>
          </select>
        </label>
        <label className="text-xs text-charcoal/65">
          Numeric value {status !== 'unavailable' ? '*' : ''}
          <input type="number" min="0" step="any" required={status !== 'unavailable'} disabled={status === 'unavailable'} value={value} onChange={(event) => setValue(event.target.value)} className={INPUT_CLASS + ' disabled:bg-cream/50'} placeholder={status === 'unavailable' ? 'No numeric value stored' : 'Enter supplied value'} />
        </label>
        <label className="text-xs text-charcoal/65">
          Unit *
          <input required maxLength={80} value={unit} onChange={(event) => setUnit(event.target.value)} className={INPUT_CLASS} placeholder="e.g. searches/month, score/scale, USD/click" />
        </label>
        <label className="text-xs text-charcoal/65">
          Metric device scope *
          <select required value={device} onChange={(event) => setDevice(event.target.value as typeof device)} className={INPUT_CLASS}>
            <option value="" disabled>Select reported device</option>
            <option value="all">All devices</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="tablet">Tablet</option>
          </select>
        </label>
        {status !== 'unavailable' && (
          <label className="text-xs text-charcoal/65">
            Evidence source *
            <select required value={evidenceSourceId} onChange={(event) => setEvidenceSourceId(event.target.value)} className={INPUT_CLASS}>
              <option value="" disabled>Select a saved source</option>
              {sources.map((source) => <option key={source.id} value={source.id}>{source.title || source.url}</option>)}
            </select>
          </label>
        )}
        {status === 'provider-reported' && (
          <label className="text-xs text-charcoal/65">
            Provider name *
            <input required maxLength={120} value={providerName} onChange={(event) => setProviderName(event.target.value)} className={INPUT_CLASS} />
          </label>
        )}
        {status === 'estimated' && (
          <label className="text-xs text-charcoal/65 sm:col-span-2">
            Estimation methodology *
            <textarea required maxLength={2000} rows={2} value={methodology} onChange={(event) => setMethodology(event.target.value)} className={INPUT_CLASS} placeholder="Explain the calculation, inputs and limitations." />
          </label>
        )}
        <label className="text-xs text-charcoal/65 sm:col-span-2">
          Notes (optional)
          <textarea maxLength={2000} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className={INPUT_CLASS} />
        </label>
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-charcoal/45">Captured at save time. Metric rows are append-only; corrections should be recorded as a new observation.</p>
          <button type="submit" disabled={saving || !contextReady || !keyword.trim() || !unit.trim() || !device || (status !== 'unavailable' && sources.length === 0)} className="btn-secondary text-sm disabled:opacity-50">
            {saving ? 'Saving metric…' : 'Save metric'}
          </button>
        </div>
      </form>

      <div className="mt-4 border-t border-gold/10 pt-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-brown">Saved metrics</h4>
        {loading ? <p className="mt-2 text-xs text-charcoal/45">Loading metrics…</p> : metrics.length === 0 ? (
          <p className="mt-2 text-xs text-charcoal/45">No keyword metrics have been recorded for this project.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {metrics.map((item) => (
              <li key={item.id} className="rounded-brand border border-gold/15 bg-cream/25 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="break-words text-sm font-medium text-brown">{item.keyword} · {item.metric_type.replaceAll('_', ' ')}</p>
                  <span className="rounded-full bg-white px-2 py-1 text-[10px] capitalize text-charcoal/65">{metricStatusLabel(item.status)}</span>
                </div>
                <p className="mt-1 text-sm text-charcoal">
                  {item.value === null ? 'Unavailable' : String(item.value) + ' ' + item.unit}
                </p>
                <p className="mt-1 text-[11px] text-charcoal/50">
                  {item.market} · {item.locale} · {item.device} · {new Date(item.captured_at).toLocaleString()}
                </p>
                {item.provider_name && <p className="mt-1 text-[11px] text-charcoal/50">Provider: {item.provider_name}</p>}
                {item.evidence_source_url && (
                  <p className="mt-1 break-all text-[11px] text-charcoal/50">
                    Evidence: <a href={item.evidence_source_url} target="_blank" rel="noopener noreferrer" className="underline">{item.evidence_source_title || item.evidence_source_url}</a>
                    {item.evidence_source_publisher ? ' · ' + item.evidence_source_publisher : ''}
                  </p>
                )}
                {item.methodology && <p className="mt-1 text-xs text-charcoal/60">{item.methodology}</p>}
                {item.notes && <p className="mt-1 text-xs text-charcoal/60">{item.notes}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
