'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';

type CandidateType = 'related_term' | 'question';
type VerificationStatus = 'unverified' | 'editor_verified' | 'needs_review' | 'rejected';

interface ResearchCandidate {
  id: string;
  project_id: string;
  candidate_type: CandidateType;
  candidate_text: string;
  normalized_text: string;
  source_type: 'editor_entered' | 'provider_result';
  provider_name: string | null;
  evidence_url: string | null;
  evidence_title: string | null;
  evidence_publisher: string | null;
  evidence_captured_at: string | null;
  verification_status: VerificationStatus;
  editorial_note: string | null;
  created_at: string;
  updated_at: string;
}

const CANDIDATE_COLUMNS = [
  'id',
  'project_id',
  'candidate_type',
  'candidate_text',
  'normalized_text',
  'source_type',
  'provider_name',
  'evidence_url',
  'evidence_title',
  'evidence_publisher',
  'evidence_captured_at',
  'verification_status',
  'editorial_note',
  'created_at',
  'updated_at',
].join(',');


function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
}

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  editor_verified: 'Editor verified',
  needs_review: 'Needs review',
  rejected: 'Rejected',
};

interface SeoResearchCandidatesPanelProps {
  projectId: string;
  supabase: ReturnType<typeof createClient>;
}

export default function SeoResearchCandidatesPanel({
  projectId,
  supabase,
}: SeoResearchCandidatesPanelProps) {
  const activeProjectId = useRef(projectId);
  const [candidates, setCandidates] = useState<ResearchCandidate[]>([]);
  const [candidateType, setCandidateType] = useState<CandidateType>('related_term');
  const [candidateText, setCandidateText] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    activeProjectId.current = projectId;
    setCandidates([]);
    setCandidateType('related_term');
    setCandidateText('');
    setEvidenceUrl('');
    setEvidenceTitle('');
    setUpdatingId(null);
    setRemovingId(null);

    async function loadCandidates() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('seo_research_candidates')
          .select(CANDIDATE_COLUMNS)
          .eq('project_id', projectId)
          .order('created_at', { ascending: false });

        if (cancelled) return;
        if (error) {
          toast.error(errorMessage(error, 'Could not load related terms and questions.'));
          setCandidates([]);
        } else {
          setCandidates((data ?? []) as unknown as ResearchCandidate[]);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(errorMessage(error, 'Could not load related terms and questions.'));
          setCandidates([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCandidates();
    return () => { cancelled = true; };
  }, [projectId, supabase]);

  async function addCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = candidateText.trim();
    if (!text || saving) return;

    const targetProjectId = projectId;
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('seo_research_candidates')
        .insert({
          project_id: targetProjectId,
          candidate_type: candidateType,
          candidate_text: text,
          source_type: 'editor_entered',
          evidence_url: evidenceUrl.trim() || null,
          evidence_title: evidenceTitle.trim() || null,
          verification_status: 'unverified',
        })
        .select(CANDIDATE_COLUMNS)
        .single();

      if (error) {
        toast.error(errorMessage(error, 'Could not save this research candidate.'));
      } else if (data) {
        if (activeProjectId.current === targetProjectId) {
          setCandidates((current) => [data as unknown as ResearchCandidate, ...current]);
          setCandidateText('');
          setEvidenceUrl('');
          setEvidenceTitle('');
        }
        toast.success('Research candidate saved.');
      }
    } catch (error) {
      toast.error(errorMessage(error, 'Could not save this research candidate.'));
    } finally {
      setSaving(false);
    }
  }

  async function updateVerification(candidate: ResearchCandidate, status: VerificationStatus) {
    if (updatingId) return;
    const targetProjectId = projectId;
    setUpdatingId(candidate.id);
    try {
      const { data, error } = await supabase
        .from('seo_research_candidates')
        .update({ verification_status: status })
        .eq('id', candidate.id)
        .eq('project_id', targetProjectId)
        .select(CANDIDATE_COLUMNS)
        .single();

      if (error) {
        toast.error(errorMessage(error, 'Could not update candidate verification.'));
      } else if (data) {
        if (activeProjectId.current === targetProjectId) {
          setCandidates((current) => current.map((item) =>
            item.id === candidate.id ? data as unknown as ResearchCandidate : item
          ));
        }
        toast.success('Candidate review status updated.');
      }
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update candidate verification.'));
    } finally {
      if (activeProjectId.current === targetProjectId) setUpdatingId(null);
    }
  }

  async function removeCandidate(candidate: ResearchCandidate) {
    if (removingId || !window.confirm(`Remove this ${candidate.candidate_type === 'question' ? 'question' : 'related term'}?`)) return;
    const targetProjectId = projectId;
    setRemovingId(candidate.id);
    try {
      const { error } = await supabase
        .from('seo_research_candidates')
        .delete()
        .eq('id', candidate.id)
        .eq('project_id', targetProjectId);

      if (error) {
        toast.error(errorMessage(error, 'Could not remove this research candidate.'));
      } else {
        if (activeProjectId.current === targetProjectId) {
          setCandidates((current) => current.filter((item) => item.id !== candidate.id));
        }
        toast.success('Research candidate removed.');
      }
    } catch (error) {
      toast.error(errorMessage(error, 'Could not remove this research candidate.'));
    } finally {
      if (activeProjectId.current === targetProjectId) setRemovingId(null);
    }
  }

  return (
    <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h3 className="font-serif text-lg text-brown">Related terms &amp; questions</h3>
        <span className="ml-auto text-xs text-charcoal/45">{candidates.length} saved</span>
      </div>
      <p className="mb-4 text-xs leading-relaxed text-charcoal/55">
        Capture useful phrases and questions from your own research. Entries are manual notes, not search-volume,
        ranking, difficulty, or verified search-intent data.
      </p>

      <form onSubmit={addCandidate} className="space-y-2 rounded-brand border border-gold/15 bg-cream/30 p-3">
        <label className="block text-xs text-charcoal/65">
          Candidate type
          <select
            aria-label="Candidate type"
            value={candidateType}
            onChange={(event) => setCandidateType(event.target.value as CandidateType)}
            className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal"
          >
            <option value="related_term">Related term</option>
            <option value="question">Question</option>
          </select>
        </label>
        <label className="block text-xs text-charcoal/65">
          {candidateType === 'question' ? 'Question' : 'Related term'}
          <input
            aria-label={candidateType === 'question' ? 'Question' : 'Related term'}
            required
            maxLength={candidateType === 'question' ? 500 : 250}
            value={candidateText}
            onChange={(event) => setCandidateText(event.target.value)}
            placeholder={candidateType === 'question' ? 'What should readers know about this topic?' : 'A related phrase to consider'}
            className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal"
          />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block text-xs text-charcoal/65">
            Evidence URL (optional)
            <input
              aria-label="Evidence URL"
              type="url"
              maxLength={2048}
              value={evidenceUrl}
              onChange={(event) => setEvidenceUrl(event.target.value)}
              placeholder="https://example.com/reference"
              className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal"
            />
          </label>
          <label className="block text-xs text-charcoal/65">
            Evidence title (optional)
            <input
              aria-label="Evidence title"
              maxLength={300}
              value={evidenceTitle}
              onChange={(event) => setEvidenceTitle(event.target.value)}
              placeholder="Reference title"
              className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal"
            />
          </label>
        </div>
        <button type="submit" disabled={saving || !candidateText.trim()} className="btn-secondary disabled:opacity-50">
          {saving ? 'Saving…' : 'Add candidate'}
        </button>
      </form>

      <ul className="mt-4 space-y-3 border-t border-gold/10 pt-3">
        {candidates.map((candidate) => (
          <li key={candidate.id} className="rounded-brand border border-gold/10 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gold">
                {candidate.candidate_type === 'question' ? 'Question' : 'Related term'}
              </span>
              <span className="text-[10px] text-charcoal/40">
                {candidate.source_type === 'provider_result' ? `Provider: ${candidate.provider_name ?? 'Unspecified'}` : 'Editor entered'}
              </span>
              <button
                type="button"
                disabled={removingId === candidate.id}
                onClick={() => void removeCandidate(candidate)}
                className="ml-auto text-xs text-red-700 underline disabled:opacity-50"
              >
                {removingId === candidate.id ? 'Removing…' : 'Remove'}
              </button>
            </div>
            <p className="mt-1 break-words text-sm font-medium text-charcoal">{candidate.candidate_text}</p>
            {(candidate.evidence_url || candidate.evidence_title) && (
              <p className="mt-1 break-words text-xs text-charcoal/55">
                {candidate.evidence_title ? `${candidate.evidence_title} · ` : ''}
                {candidate.evidence_url && (
                  <a href={candidate.evidence_url} target="_blank" rel="noopener noreferrer" className="underline">
                    Open evidence
                  </a>
                )}
              </p>
            )}
            <label className="mt-2 block text-xs text-charcoal/55">
              Review status
              <select
                aria-label={`Review status for ${candidate.candidate_text}`}
                value={candidate.verification_status}
                disabled={updatingId === candidate.id}
                onChange={(event) => void updateVerification(candidate, event.target.value as VerificationStatus)}
                className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-2 py-1.5 text-xs text-charcoal sm:max-w-xs"
              >
                {Object.entries(VERIFICATION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </li>
        ))}
        {!loading && candidates.length === 0 && (
          <li className="text-xs text-charcoal/40">No related terms or questions saved for this project.</li>
        )}
        {loading && <li className="text-xs text-charcoal/40">Loading saved candidates…</li>}
      </ul>
    </section>
  );
}
