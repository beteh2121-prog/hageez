'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Plus, Search, Link2, Save, FileText, Layers3, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Breadcrumb from '@/components/admin/Breadcrumb';
import SeoResearchCandidatesPanel from '@/components/admin/SeoResearchCandidatesPanel';
import SeoSearchObservationsPanel from '@/components/admin/SeoSearchObservationsPanel';
import SeoKeywordMetricsPanel from '@/components/admin/SeoKeywordMetricsPanel';
import { createClient } from '@/lib/supabase/client';
import { assessResearchProjectForPrewriting } from '@/lib/seo/prewriting-workspace-adapter';
import { assessResearchProjectSearchContext } from '@/lib/seo/search-context-workspace-adapter';
import {
  buildPrewritingDecisionHistoryInsert,
  PREWRITING_DECISION_HISTORY_COLUMNS,
  type PrewritingDecisionHistoryRow,
} from '@/lib/seo/prewriting-decision-history';
import {
  createPrewritingDecisionRecord,
  validatePrewritingDecisionRecord,
  type EvidenceReadiness,
  type PrewritingAction,
  type PrewritingDecisionRecord,
} from '@/lib/seo/prewriting-decision';

type ContentType =
  | 'blog_article'
  | 'merchandise'
  | 'book'
  | 'ebook'
  | 'digital_download'
  | 'collection_category';

type ProjectStatus = 'draft' | 'researching' | 'brief_ready' | 'archived';

interface ResearchProject {
  id: string;
  title: string;
  content_type: ContentType;
  topic: string;
  primary_keyword: string | null;
  locale: string;
  language: string;
  target_market: string | null;
  device: 'all' | 'desktop' | 'mobile' | 'tablet';
  status: ProjectStatus;
  updated_at: string;
  target_content_ref: string | null;
}

interface ResearchSource {
  id: string;
  project_id: string;
  url: string;
  title: string | null;
  publisher: string | null;
  published_at: string | null;
  evidence_excerpt: string | null;
  verification_status: 'unverified' | 'editor_verified' | 'needs_review';
  captured_at: string;
}

interface ContentBrief {
  id: string;
  project_id: string;
  search_intent: string | null;
  intent_confidence: 'not_assessed' | 'low' | 'medium' | 'high';
  recommended_format: string | null;
  unique_angle: string | null;
  outline: Array<{ heading?: string; level?: number }>;
  status: 'draft' | 'in_review' | 'approved';
}

const CONTENT_TYPES: Array<{ value: ContentType; label: string; hint: string }> = [
  { value: 'blog_article', label: 'Blog article', hint: 'Article outline, reader questions, evidence, and internal links.' },
  { value: 'merchandise', label: 'Physical merchandise', hint: 'Product intent, audience, accurate attributes, and Product/Offer review.' },
  { value: 'book', label: 'KDP book', hint: 'Book topic, author/title positioning, bibliographic facts, and Book schema.' },
  { value: 'ebook', label: 'eBook', hint: 'Reader use case, format, delivery facts, and landing-page content.' },
  { value: 'digital_download', label: 'Digital download', hint: 'File format, use case, delivery details, and DigitalDocument review.' },
  { value: 'collection_category', label: 'Collection / category', hint: 'Category intent, unique introduction, canonical checks, and relevant items.' },
];

const EMPTY_BRIEF = {
  searchIntent: '',
  confidence: 'not_assessed' as ContentBrief['intent_confidence'],
  format: '',
  uniqueAngle: '',
  outline: '',
};

function contentTypeLabel(value: ContentType): string {
  return CONTENT_TYPES.find((item) => item.value === value)?.label ?? value;
}

function suggestedFormat(value: ContentType): string {
  switch (value) {
    case 'blog_article': return 'Helpful article / guide';
    case 'merchandise': return 'Product detail page';
    case 'book': return 'Book detail page';
    case 'ebook': return 'eBook landing page';
    case 'digital_download': return 'Digital product page';
    case 'collection_category': return 'Collection / category page';
  }
}

export default function SeoResearchWorkspace() {
  const [supabase] = useState(() => createClient());
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingProject, setSavingProject] = useState(false);
  const [editingProject, setEditingProject] = useState(false);
  const [projectEdit, setProjectEdit] = useState({ title: '', topic: '', keyword: '', targetMarket: '', device: 'all' as ResearchProject['device'] });
  const [savingProjectEdit, setSavingProjectEdit] = useState(false);
  const [pageError, setPageError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const selectedProjectIdRef = useRef(selectedProjectId);

  // Keep the async-response guard in sync in the same event as selection.
  function selectProject(projectId: string) {
    selectedProjectIdRef.current = projectId;
    setSelectedProjectId(projectId);
    // Project-specific edit state must never carry over to another project.
    setEditingProject(false);
    setEditingSourceId(null);
    setEvidenceReadiness('not_reviewed');
    setSelectedPrewritingAction('gather_more_evidence');
    setPrewritingActionTouched(false);
    setDecisionRationale('');
    setOverrideReason('');
    clearDecisionDraft();
    setDecisionHistory([]);
    setLoadingDecisionHistory(false);
  }

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [keyword, setKeyword] = useState('');
  const [contentType, setContentType] = useState<ContentType>('blog_article');
  const [locale, setLocale] = useState('en-US');
  const [language, setLanguage] = useState('English');
  const [targetMarket, setTargetMarket] = useState('');
  const [device, setDevice] = useState<ResearchProject['device']>('all');
  const [audience, setAudience] = useState('');
  const [targetRef, setTargetRef] = useState('');
  const [editorialContext, setEditorialContext] = useState('');

  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [briefId, setBriefId] = useState<string | null>(null);
  const [brief, setBrief] = useState(EMPTY_BRIEF);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [savingSource, setSavingSource] = useState(false);
  const [savingBrief, setSavingBrief] = useState(false);
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourcePublisher, setSourcePublisher] = useState('');
  const [sourceEvidence, setSourceEvidence] = useState('');
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [sourceEdit, setSourceEdit] = useState({ url: '', title: '', publisher: '', evidence: '' });
  const [savingSourceEdit, setSavingSourceEdit] = useState(false);
  const [evidenceReadiness, setEvidenceReadiness] = useState<EvidenceReadiness>('not_reviewed');
  const [selectedPrewritingAction, setSelectedPrewritingAction] = useState<PrewritingAction>('gather_more_evidence');
  const [prewritingActionTouched, setPrewritingActionTouched] = useState(false);
  const [decisionRationale, setDecisionRationale] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [decisionDraft, setDecisionDraft] = useState<PrewritingDecisionRecord | null>(null);
  const [decisionSubmissionKey, setDecisionSubmissionKey] = useState<string | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionHistory, setDecisionHistory] = useState<PrewritingDecisionHistoryRow[]>([]);
  const [loadingDecisionHistory, setLoadingDecisionHistory] = useState(false);

  function clearDecisionDraft() {
    setDecisionDraft(null);
    setDecisionSubmissionKey(null);
  }

  function resetPrewritingReview() {
    setEvidenceReadiness('not_reviewed');
    setPrewritingActionTouched(false);
    setDecisionRationale('');
    setOverrideReason('');
    clearDecisionDraft();
  }

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setPageError('');
    const { data, error } = await supabase
      .from('seo_research_projects')
      .select('id,title,content_type,topic,primary_keyword,locale,language,target_market,device,status,updated_at,target_content_ref')
      .order('updated_at', { ascending: false });

    if (error) {
      setPageError(error.message);
      setProjects([]);
    } else {
      const rows = (data ?? []) as ResearchProject[];
      setProjects(rows);
      if (!selectedProjectIdRef.current && rows[0]) selectProject(rows[0].id);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null;
  const prewritingAssessment = useMemo(() => selectedProject
    ? assessResearchProjectForPrewriting({
      topic: selectedProject.topic,
      primaryKeyword: selectedProject.primary_keyword,
      locale: selectedProject.locale,
      contentType: selectedProject.content_type,
      evidenceReadiness,
    })
    : null, [selectedProject, evidenceReadiness]);

  const searchContextAssessment = useMemo(() => selectedProject
    ? assessResearchProjectSearchContext({
      topic: selectedProject.topic,
      primaryKeyword: selectedProject.primary_keyword,
      locale: selectedProject.locale,
      language: selectedProject.language,
      targetMarket: selectedProject.target_market,
      device: selectedProject.device,
      contentType: selectedProject.content_type,
    })
    : null, [selectedProject]);

  useEffect(() => {
    if (prewritingAssessment && !prewritingActionTouched) {
      setSelectedPrewritingAction(prewritingAssessment.recommendation);
    }
  }, [prewritingAssessment, prewritingActionTouched]);
  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return projects;
    return projects.filter((project) =>
      [project.title, project.topic, project.primary_keyword ?? '', contentTypeLabel(project.content_type)]
        .some((value) => value.toLowerCase().includes(term))
    );
  }, [projects, search]);

  useEffect(() => {
    if (!selectedProjectId) {
      setSources([]);
      setBriefId(null);
      setBrief(EMPTY_BRIEF);
      setDecisionHistory([]);
      setLoadingDecisionHistory(false);
      setLoadingDetails(false);
      return;
    }

    let cancelled = false;
    // Clear the previous project's details immediately so they cannot appear
    // under the newly selected project while its records are loading.
    setSources([]);
    setBriefId(null);
    setBrief(EMPTY_BRIEF);
    setDecisionHistory([]);
    setLoadingDecisionHistory(true);
    setLoadingDetails(true);

    async function loadDetails() {
      const [sourceResult, briefResult, decisionResult] = await Promise.all([
        supabase
          .from('seo_research_sources')
          .select('id,project_id,url,title,publisher,published_at,evidence_excerpt,verification_status,captured_at')
          .eq('project_id', selectedProjectId)
          .order('captured_at', { ascending: false }),
        supabase
          .from('seo_content_briefs')
          .select('id,project_id,search_intent,intent_confidence,recommended_format,unique_angle,outline,status')
          .eq('project_id', selectedProjectId)
          .maybeSingle(),
        supabase
          .from('seo_prewrite_decisions')
          .select(PREWRITING_DECISION_HISTORY_COLUMNS)
          .eq('project_id', selectedProjectId)
          .order('decided_at', { ascending: false })
          .order('id', { ascending: false }),
      ]);

      // The ref is updated synchronously by selectProject, before React runs this effect's cleanup.
      // Check both guards so a response resolving in that narrow transition cannot overwrite the new selection.
      if (cancelled || selectedProjectIdRef.current !== selectedProjectId) return;
      if (sourceResult.error) {
        toast.error('Could not load source references.');
        setSources([]);
      } else {
        setSources((sourceResult.data ?? []) as ResearchSource[]);
      }
      if (briefResult.error) {
        toast.error('Could not load the content brief.');
        setBriefId(null);
        setBrief(EMPTY_BRIEF);
      } else if (briefResult.data) {
        const saved = briefResult.data as ContentBrief;
        setBriefId(saved.id);
        setBrief({
          searchIntent: saved.search_intent ?? '',
          confidence: saved.intent_confidence,
          format: saved.recommended_format ?? '',
          uniqueAngle: saved.unique_angle ?? '',
          outline: (saved.outline ?? []).map((item) => item.heading ?? '').join('\n'),
        });
      } else {
        setBriefId(null);
        setBrief({ ...EMPTY_BRIEF, format: suggestedFormat(selectedProject?.content_type ?? 'blog_article') });
      }
      if (decisionResult.error) {
        toast.error('Could not load saved decision history.');
        setDecisionHistory([]);
      } else {
        setDecisionHistory((decisionResult.data ?? []) as unknown as PrewritingDecisionHistoryRow[]);
      }
      setLoadingDecisionHistory(false);
      setLoadingDetails(false);
    }

    void loadDetails();
    return () => { cancelled = true; };
  }, [selectedProjectId, selectedProject?.content_type, supabase]);

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !topic.trim()) return;
    setSavingProject(true);
    const { data, error } = await supabase
      .from('seo_research_projects')
      .insert({
        title: title.trim(),
        content_type: contentType,
        topic: topic.trim(),
        primary_keyword: keyword.trim() || null,
        locale: locale.trim(),
        language: language.trim(),
        target_market: targetMarket.trim() || null,
        device,
        audience: audience.trim() || null,
        target_content_ref: targetRef.trim() || null,
        editorial_context: editorialContext.trim() || null,
      })
      .select('id,title,content_type,topic,primary_keyword,locale,language,target_market,device,status,updated_at,target_content_ref')
      .single();

    if (error) {
      toast.error(error.message || 'Could not create research project.');
    } else if (data) {
      const created = data as ResearchProject;
      setProjects((current) => [created, ...current]);
      selectProject(created.id);
      setTitle('');
      setTopic('');
      setKeyword('');
      setTargetMarket('');
      setDevice('all');
      setAudience('');
      setTargetRef('');
      setEditorialContext('');
      toast.success('Research project created.');
    }
    setSavingProject(false);
  }

  function beginProjectEdit(project: ResearchProject) {
    setProjectEdit({ title: project.title, topic: project.topic, keyword: project.primary_keyword ?? '', targetMarket: project.target_market ?? '', device: project.device });
    setEditingProject(true);
  }

  async function saveProjectEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject || !projectEdit.title.trim() || !projectEdit.topic.trim()) return;
    setSavingProjectEdit(true);
    const { data, error } = await supabase
      .from('seo_research_projects')
      .update({
        title: projectEdit.title.trim(),
        topic: projectEdit.topic.trim(),
        primary_keyword: projectEdit.keyword.trim() || null,
        target_market: projectEdit.targetMarket.trim() || null,
        device: projectEdit.device,
        updated_at: new Date().toISOString(),
        updated_by: (await supabase.auth.getUser()).data.user?.id ?? null,
      })
      .eq('id', selectedProject.id)
      .select('id,title,content_type,topic,primary_keyword,locale,language,target_market,device,status,updated_at,target_content_ref')
      .single();
    if (error) {
      toast.error(error.message || 'Could not update project.');
    } else {
      setProjects((current) => current.map((item) => item.id === selectedProject.id ? data as ResearchProject : item));
      if (selectedProjectIdRef.current === selectedProject.id) setEditingProject(false);
      resetPrewritingReview();
      toast.success('Research project updated.');
    }
    setSavingProjectEdit(false);
  }

  async function deleteProject() {
    if (!selectedProject) return;
    const confirmed = window.confirm(`Delete "${selectedProject.title}" and its saved sources and content brief? This cannot be undone.`);
    if (!confirmed) return;
    const id = selectedProject.id;
    const { error } = await supabase.from('seo_research_projects').delete().eq('id', id);
    if (error) {
      toast.error(error.message || 'Could not delete project.');
      return;
    }
    setProjects((current) => current.filter((item) => item.id !== id));
    if (selectedProjectIdRef.current === id) {
      selectProject('');
      setEditingProject(false);
    }
    toast.success('Research project and its associated research records deleted.');
  }

  function beginSourceEdit(source: ResearchSource) {
    setEditingSourceId(source.id);
    setSourceEdit({ url: source.url, title: source.title ?? '', publisher: source.publisher ?? '', evidence: source.evidence_excerpt ?? '' });
  }

  async function saveSourceEdit(event: FormEvent<HTMLFormElement>, sourceId: string) {
    event.preventDefault();
    let parsed: URL;
    try {
      parsed = new URL(sourceEdit.url.trim());
    } catch {
      toast.error('Enter a valid source URL.');
      return;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      toast.error('Source URLs must use HTTP or HTTPS.');
      return;
    }
    if (parsed.username || parsed.password) {
      toast.error('Source URLs cannot contain embedded credentials.');
      return;
    }
    parsed.hash = '';
    const safeUrl = parsed.toString();
    const normalizedUrl = parsed.protocol + '//' + parsed.host.toLowerCase() + parsed.pathname + parsed.search;
    setSavingSourceEdit(true);
    const { data, error } = await supabase
      .from('seo_research_sources')
      .update({
        url: safeUrl,
        normalized_url: normalizedUrl,
        title: sourceEdit.title.trim() || null,
        publisher: sourceEdit.publisher.trim() || null,
        evidence_excerpt: sourceEdit.evidence.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sourceId)
      .select('id,project_id,url,title,publisher,published_at,evidence_excerpt,verification_status,captured_at')
      .single();
    if (error) {
      toast.error(error.code === '23505' ? 'This source is already saved in the project.' : error.message || 'Could not update source.');
    } else {
      if (selectedProjectIdRef.current === data.project_id) {
        setSources((current) => current.map((item) => item.id === sourceId ? data as ResearchSource : item));
        setEditingSourceId(null);
        resetPrewritingReview();
      }
      toast.success('Source reference updated.');
    }
    setSavingSourceEdit(false);
  }

  async function deleteSource(source: ResearchSource) {
    if (!window.confirm(`Delete this saved source reference?

${source.title || source.url}`)) return;
    const { error } = await supabase.from('seo_research_sources').delete().eq('id', source.id);
    if (error) {
      toast.error(error.message || 'Could not delete source.');
      return;
    }
    if (selectedProjectIdRef.current === source.project_id) {
      setSources((current) => current.filter((item) => item.id !== source.id));
      if (editingSourceId === source.id) setEditingSourceId(null);
      resetPrewritingReview();
    }
    toast.success('Source reference deleted.');
  }

  async function addSource(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject || !sourceUrl.trim()) return;
    let parsed: URL;
    try {
      parsed = new URL(sourceUrl.trim());
    } catch {
      toast.error('Enter a valid source URL.');
      return;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      toast.error('Source URLs must use HTTP or HTTPS.');
      return;
    }
    if (parsed.username || parsed.password) {
      toast.error('Source URLs cannot contain embedded credentials.');
      return;
    }
    parsed.hash = '';
    const safeUrl = parsed.toString();
    const normalizedUrl = parsed.protocol + '//' + parsed.host.toLowerCase() + parsed.pathname + parsed.search;

    const projectId = selectedProject.id;
    setSavingSource(true);
    const { data, error } = await supabase
      .from('seo_research_sources')
      .insert({
        project_id: projectId,
        url: safeUrl,
        normalized_url: normalizedUrl,
        title: sourceTitle.trim() || null,
        publisher: sourcePublisher.trim() || null,
        evidence_excerpt: sourceEvidence.trim() || null,
      })
      .select('id,project_id,url,title,publisher,published_at,evidence_excerpt,verification_status,captured_at')
      .single();

    if (error) {
      toast.error(error.code === '23505' ? 'This source is already saved in the project.' : error.message);
    } else if (data) {
      if (selectedProjectIdRef.current === projectId) {
        setSources((current) => [data as ResearchSource, ...current]);
        resetPrewritingReview();
        setSourceUrl('');
        setSourceTitle('');
        setSourcePublisher('');
        setSourceEvidence('');
      }
      toast.success('Source reference saved. HaGeez did not fetch the URL.');
    }
    setSavingSource(false);
  }

  async function preparePrewritingDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject || !prewritingAssessment) return;
    if (!decisionRationale.trim()) {
      toast.error('Add a rationale for the editor decision.');
      return;
    }
    const isOverride = selectedPrewritingAction !== prewritingAssessment.recommendation;
    if (isOverride && !overrideReason.trim()) {
      toast.error('Explain why the selected action differs from the recommendation.');
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user?.id) {
      toast.error('A signed-in editor is required to prepare this decision.');
      return;
    }

    const record = createPrewritingDecisionRecord({
      id: `draft-${selectedProject.id}-${Date.now()}`,
      query: prewritingAssessment.query,
      contentType: selectedProject.content_type,
      intent: prewritingAssessment.intentAnalysis.primaryIntent,
      intentConfidence: prewritingAssessment.intentAnalysis.confidence,
      contentTypeFit: prewritingAssessment.contentTypeFit.fit,
      evidenceReadiness,
      selectedAction: selectedPrewritingAction,
      rationale: decisionRationale,
      overrideReason: isOverride ? overrideReason : null,
      decidedBy: authData.user.id,
      decidedAt: new Date().toISOString(),
    });
    const errors = validatePrewritingDecisionRecord(record);
    if (errors.length) {
      toast.error(errors[0]);
      return;
    }
    setDecisionDraft(record);
    setDecisionSubmissionKey(crypto.randomUUID());
    toast.success('Decision draft prepared. Save it to the project history when ready.');
  }

  async function savePrewritingDecision() {
    if (!selectedProject || !prewritingAssessment || !decisionDraft || !decisionSubmissionKey || savingDecision) return;
    const projectId = selectedProject.id;
    const payload = buildPrewritingDecisionHistoryInsert({
      project: selectedProject,
      sources,
      assessment: prewritingAssessment,
      decision: decisionDraft,
      submissionKey: decisionSubmissionKey,
    });

    setSavingDecision(true);
    try {
      const { data, error } = await supabase
        .from('seo_prewrite_decisions')
        .insert(payload)
        .select(PREWRITING_DECISION_HISTORY_COLUMNS)
        .single();

      let saved = data as PrewritingDecisionHistoryRow | null;
      if (error?.code === '23505') {
        // A retry after a lost response may hit the unique request key. Recover
        // the already-committed event instead of creating a duplicate decision.
        const existing = await supabase
          .from('seo_prewrite_decisions')
          .select(PREWRITING_DECISION_HISTORY_COLUMNS)
          .eq('project_id', projectId)
          .eq('submission_key', decisionSubmissionKey)
          .maybeSingle();
        if (!existing.error && existing.data) saved = existing.data as unknown as PrewritingDecisionHistoryRow;
      }

      if (!saved) {
        toast.error(error?.message || 'Could not save the decision to history. Your draft is still available to retry.');
        return;
      }

      if (selectedProjectIdRef.current === projectId) {
        setDecisionHistory((current) => [saved!, ...current.filter((item) => item.id !== saved!.id)]);
        clearDecisionDraft();
      }
      toast.success(error?.code === '23505'
        ? 'This decision was already saved. The existing history entry has been restored.'
        : 'Decision saved to project history.');
    } catch {
      toast.error('Could not confirm the decision save. Your draft is still available to retry safely.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function saveBrief(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject) return;
    const outline = brief.outline
      .split('\n')
      .map((heading) => heading.trim())
      .filter(Boolean)
      .map((heading) => ({ heading, level: 2 }));

    const projectId = selectedProject.id;
    setSavingBrief(true);
    const { data, error } = await supabase
      .from('seo_content_briefs')
      .upsert({
        project_id: projectId,
        search_intent: brief.searchIntent.trim() || null,
        intent_confidence: brief.confidence,
        recommended_format: brief.format.trim() || null,
        unique_angle: brief.uniqueAngle.trim() || null,
        outline,
        updated_by: (await supabase.auth.getUser()).data.user?.id ?? null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'project_id' })
      .select('id')
      .single();

    if (error) {
      toast.error(error.message || 'Could not save the brief.');
    } else if (data) {
      if (selectedProjectIdRef.current === projectId) setBriefId(data.id as string);
      toast.success('Content brief saved.');
      const { error: statusError } = await supabase
        .from('seo_research_projects')
        .update({ status: 'brief_ready', updated_at: new Date().toISOString() })
        .eq('id', projectId);
      if (statusError) {
        toast.error('Brief saved, but the project status could not be updated.');
      } else {
        setProjects((current) => current.map((project) =>
          project.id === projectId ? { ...project, status: 'brief_ready' } : project
        ));
      }
    }
    setSavingBrief(false);
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'SEO Research' }]} />
      <div>
        <h1 className="font-serif text-2xl text-brown">Unified SEO & AI-Search Research</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-charcoal/60">
          Plan improvements for blog articles, merchandise, books, eBooks, downloads, and collections in one workspace.
          Research notes and briefs stay separate from your existing catalog and publishing editors.
        </p>
      </div>

      {pageError && (
        <div className="rounded-brand border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Research storage is not available yet. The feature needs its reviewed database migration before it can be used.
          <p className="mt-1 text-xs opacity-80">{pageError}</p>
        </div>
      )}

      <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-4 w-4 text-gold" />
          <h2 className="font-serif text-lg text-brown">Create research project</h2>
        </div>
        <form onSubmit={createProject} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm text-charcoal/70">
            Project name *
            <input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="e.g. Improve the Orthodox study Bible page" />
          </label>
          <label className="text-sm text-charcoal/70">
            Content type *
            <select value={contentType} onChange={(event) => setContentType(event.target.value as ContentType)} className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal">
              {CONTENT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="text-sm text-charcoal/70">
            Topic *
            <input required maxLength={500} value={topic} onChange={(event) => setTopic(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="What should this content help people find?" />
          </label>
          <label className="text-sm text-charcoal/70">
            Primary keyword
            <input maxLength={200} value={keyword} onChange={(event) => setKeyword(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="Optional target phrase" />
          </label>
          <label className="text-sm text-charcoal/70">
            Target market
            <input maxLength={120} value={targetMarket} onChange={(event) => setTargetMarket(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="e.g. United States (leave blank if unknown)" />
          </label>
          <label className="text-sm text-charcoal/70">
            Locale
            <input required maxLength={35} value={locale} onChange={(event) => setLocale(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
          </label>
          <label className="text-sm text-charcoal/70">
            Language
            <input required maxLength={80} value={language} onChange={(event) => setLanguage(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
          </label>
          <label className="text-sm text-charcoal/70">
            Device focus
            <select value={device} onChange={(event) => setDevice(event.target.value as ResearchProject['device'])} className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal">
              <option value="all">All devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
          </label>
          <label className="text-sm text-charcoal/70">
            Existing content reference
            <input maxLength={512} value={targetRef} onChange={(event) => setTargetRef(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="Existing slug, ASIN, or record ID" />
          </label>
          <label className="text-sm text-charcoal/70">
            Audience
            <input maxLength={2000} value={audience} onChange={(event) => setAudience(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="Optional audience context" />
          </label>
          <label className="text-sm text-charcoal/70 md:col-span-2 xl:col-span-3">
            Editorial context
            <textarea maxLength={10000} rows={2} value={editorialContext} onChange={(event) => setEditorialContext(event.target.value)} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="Brand voice, facts to preserve, goals, and constraints." />
          </label>
          <div className="flex items-center justify-between gap-3 md:col-span-2 xl:col-span-3">
            <p className="text-xs text-charcoal/45">{CONTENT_TYPES.find((item) => item.value === contentType)?.hint}</p>
            <button type="submit" disabled={savingProject || !title.trim() || !topic.trim() || Boolean(pageError)} className="btn-primary inline-flex shrink-0 items-center gap-2 disabled:opacity-50">
              <Plus className="h-4 w-4" /> {savingProject ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.8fr)]">
        <section className="rounded-brand-md border border-gold/10 bg-white p-4 shadow-gold-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg text-brown">Research projects</h2>
            <span className="text-xs text-charcoal/45">{projects.length}</span>
          </div>
          <label className="mb-3 flex items-center gap-2 rounded-brand border border-gold/15 px-3">
            <Search className="h-4 w-4 text-charcoal/40" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter projects…" className="w-full bg-transparent py-2 text-sm outline-none" />
          </label>
          {loading ? <p className="py-6 text-sm text-charcoal/50">Loading projects…</p> : (
            <ul className="space-y-2">
              {filteredProjects.map((project) => (
                <li key={project.id}>
                  <button type="button" onClick={() => selectProject(project.id)} className={`w-full rounded-brand border p-3 text-left transition-colors ${selectedProjectId === project.id ? 'border-gold bg-cream' : 'border-transparent bg-cream/40 hover:border-gold/30'}`}>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-charcoal/45">{contentTypeLabel(project.content_type)}</span>
                    <span className="mt-1 block font-medium text-brown">{project.title}</span>
                    <span className="mt-1 block line-clamp-2 text-xs text-charcoal/55">{project.topic}</span>
                    <span className="mt-2 inline-block rounded-full bg-white px-2 py-0.5 text-[11px] capitalize text-charcoal/55">{project.status.replace('_', ' ')}</span>
                  </button>
                </li>
              ))}
              {!filteredProjects.length && <li className="py-8 text-center text-sm text-charcoal/45">No research projects yet.</li>}
            </ul>
          )}
        </section>

        <section className="space-y-5">
          {!selectedProject ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-brand-md border border-dashed border-gold/25 bg-white p-8 text-center">
              <Layers3 className="mb-3 h-8 w-8 text-gold/60" />
              <h2 className="font-serif text-lg text-brown">Choose a research project</h2>
              <p className="mt-1 max-w-sm text-sm text-charcoal/50">Create a project or select one from the list to add source evidence and an editable content brief.</p>
            </div>
          ) : (
            <>
              <div className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/45">{contentTypeLabel(selectedProject.content_type)}</p>
                    <h2 className="mt-1 font-serif text-xl text-brown">{selectedProject.title}</h2>
                    <p className="mt-1 text-sm text-charcoal/60">{selectedProject.topic}</p>
                    {selectedProject.primary_keyword && <p className="mt-2 text-xs text-charcoal/50">Primary keyword: {selectedProject.primary_keyword}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cream px-3 py-1 text-xs capitalize text-charcoal/60">{selectedProject.status.replace('_', ' ')}</span>
                    <button type="button" onClick={() => editingProject ? setEditingProject(false) : beginProjectEdit(selectedProject)} className="inline-flex items-center gap-1 rounded-brand border border-gold/20 px-2 py-1 text-xs text-brown">
                      {editingProject ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}{editingProject ? 'Cancel edit' : 'Edit project'}
                    </button>
                    <button type="button" onClick={() => void deleteProject()} className="inline-flex items-center gap-1 rounded-brand border border-red-200 px-2 py-1 text-xs text-red-700">
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
                {editingProject && (
                  <form onSubmit={saveProjectEdit} className="mt-4 grid gap-2 border-t border-gold/10 pt-4 md:grid-cols-2">
                    <label className="text-xs text-charcoal/60">Project name<input required maxLength={180} value={projectEdit.title} onChange={(event) => setProjectEdit((v) => ({ ...v, title: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" /></label>
                    <label className="text-xs text-charcoal/60">Primary keyword<input maxLength={200} value={projectEdit.keyword} onChange={(event) => setProjectEdit((v) => ({ ...v, keyword: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" /></label>
                    <label className="text-xs text-charcoal/60">Target market<input maxLength={120} value={projectEdit.targetMarket} onChange={(event) => setProjectEdit((v) => ({ ...v, targetMarket: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" placeholder="Leave blank if unknown" /></label>
                    <label className="text-xs text-charcoal/60">Device focus<select value={projectEdit.device} onChange={(event) => setProjectEdit((v) => ({ ...v, device: event.target.value as ResearchProject['device'] }))} className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal"><option value="all">All devices</option><option value="desktop">Desktop</option><option value="mobile">Mobile</option><option value="tablet">Tablet</option></select></label>
                    <label className="text-xs text-charcoal/60 md:col-span-2">Topic<input required maxLength={500} value={projectEdit.topic} onChange={(event) => setProjectEdit((v) => ({ ...v, topic: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" /></label>
                    <div className="md:col-span-2"><button type="submit" disabled={savingProjectEdit} className="btn-primary text-sm disabled:opacity-50">{savingProjectEdit ? 'Saving…' : 'Save project changes'}</button></div>
                  </form>
                )}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-gold" />
                    <h3 className="font-serif text-lg text-brown">Source references</h3>
                    <span className="ml-auto text-xs text-charcoal/45">{sources.length}</span>
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-charcoal/50">Save URLs and editor-entered evidence. This workspace does not crawl or fetch source pages.</p>
                  <form onSubmit={addSource} className="space-y-2">
                    <input required type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://example.com/source" className="w-full rounded-brand border border-gold/20 px-3 py-2 text-sm" />
                    <input value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} placeholder="Source title (optional)" className="w-full rounded-brand border border-gold/20 px-3 py-2 text-sm" />
                    <input value={sourcePublisher} onChange={(event) => setSourcePublisher(event.target.value)} placeholder="Publisher (optional)" className="w-full rounded-brand border border-gold/20 px-3 py-2 text-sm" />
                    <textarea rows={2} maxLength={5000} value={sourceEvidence} onChange={(event) => setSourceEvidence(event.target.value)} placeholder="Short evidence excerpt or notes (optional)" className="w-full rounded-brand border border-gold/20 px-3 py-2 text-sm" />
                    <button type="submit" disabled={savingSource || !sourceUrl.trim()} className="btn-secondary inline-flex items-center gap-2 disabled:opacity-50">
                      <Plus className="h-4 w-4" /> {savingSource ? 'Saving…' : 'Save source'}
                    </button>
                  </form>
                  <ul className="mt-4 space-y-3 border-t border-gold/10 pt-3">
                    {sources.map((source) => (
                      <li key={source.id} className="min-w-0">
                        {editingSourceId === source.id ? (
                          <form onSubmit={(event) => void saveSourceEdit(event, source.id)} className="space-y-2 rounded-brand border border-gold/20 bg-cream/40 p-3">
                            <input type="url" required value={sourceEdit.url} onChange={(event) => setSourceEdit((v) => ({ ...v, url: event.target.value }))} maxLength={2048} placeholder="Source URL" className="w-full rounded-brand border border-gold/20 px-2 py-1.5 text-sm" />
                            <input value={sourceEdit.title} onChange={(event) => setSourceEdit((v) => ({ ...v, title: event.target.value }))} maxLength={500} placeholder="Source title" className="w-full rounded-brand border border-gold/20 px-2 py-1.5 text-sm" />
                            <input value={sourceEdit.publisher} onChange={(event) => setSourceEdit((v) => ({ ...v, publisher: event.target.value }))} maxLength={250} placeholder="Publisher" className="w-full rounded-brand border border-gold/20 px-2 py-1.5 text-sm" />
                            <textarea value={sourceEdit.evidence} onChange={(event) => setSourceEdit((v) => ({ ...v, evidence: event.target.value }))} maxLength={5000} rows={3} placeholder="Evidence excerpt or notes" className="w-full rounded-brand border border-gold/20 px-2 py-1.5 text-sm" />
                            <div className="flex gap-2"><button type="submit" disabled={savingSourceEdit} className="btn-secondary text-xs">{savingSourceEdit ? 'Saving…' : 'Save'}</button><button type="button" onClick={() => setEditingSourceId(null)} className="rounded-brand border border-gold/20 px-3 py-1 text-xs">Cancel</button></div>
                          </form>
                        ) : (
                          <>
                            <a href={source.url} target="_blank" rel="noreferrer" className="break-all text-sm font-medium text-brown hover:underline">{source.title || source.url}</a>
                            <p className="mt-1 text-xs text-charcoal/45">{source.publisher || 'Publisher not recorded'} · {source.verification_status.replace('_', ' ')}</p>
                            {source.evidence_excerpt && <p className="mt-1 text-xs leading-relaxed text-charcoal/60">{source.evidence_excerpt}</p>}
                            <div className="mt-2 flex gap-3"><button type="button" onClick={() => beginSourceEdit(source)} className="inline-flex items-center gap-1 text-xs text-brown hover:underline"><Pencil className="h-3 w-3" /> Edit</button><button type="button" onClick={() => void deleteSource(source)} className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button></div>
                          </>
                        )}
                      </li>
                    ))}
                    {!loadingDetails && sources.length === 0 && <li className="text-xs text-charcoal/40">No source references saved.</li>}
                  </ul>
                </section>

                <section aria-labelledby="search-context-heading" className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 id="search-context-heading" className="font-serif text-lg text-brown">Shared search context</h3>
                    <span role="status" className={searchContextAssessment?.ready
                      ? 'rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800'
                      : 'rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900'}>
                      {searchContextAssessment?.ready ? 'Scope ready' : 'Scope incomplete'}
                    </span>
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-charcoal/55">
                    This scope is derived only from the selected saved project. It is the common contract for intent, keyword metrics and SERP observations; it does not trigger a provider request.
                  </p>
                  {searchContextAssessment && (
                    <>
                      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Query</dt>
                          <dd className="mt-1 break-words text-sm text-charcoal">{searchContextAssessment.context.query || 'Not configured'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Locale</dt>
                          <dd className="mt-1 text-sm text-charcoal">{searchContextAssessment.context.locale || 'Not configured'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Language</dt>
                          <dd className="mt-1 text-sm text-charcoal">{searchContextAssessment.context.language || 'Not configured'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Target market</dt>
                          <dd className="mt-1 text-sm text-charcoal">{searchContextAssessment.context.market || 'Not configured'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Device</dt>
                          <dd className="mt-1 text-sm text-charcoal">{searchContextAssessment.context.device}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Content type</dt>
                          <dd className="mt-1 text-sm text-charcoal">{contentTypeLabel(searchContextAssessment.context.contentType)}</dd>
                        </div>
                      </dl>
                      {!searchContextAssessment.ready && (
                        <div className="mt-3 rounded-brand border border-amber-200 bg-amber-50/60 p-3">
                          <p className="text-xs font-semibold text-amber-950">Evidence context cannot be validated yet</p>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-amber-950/80">
                            {searchContextAssessment.errors.map((error) => <li key={error}>{error}</li>)}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                  <p className="mt-3 text-xs leading-relaxed text-charcoal/55">
                    Related terms and questions below remain editor-entered research candidates, not verified SERP observations. Keyword metrics and SERP evidence must retain their own provenance and matching query, locale, market and device scope; unavailable values are never estimated.
                  </p>
                </section>

                <SeoSearchObservationsPanel
                  projectId={selectedProject.id}
                  context={searchContextAssessment!.context}
                  contextReady={searchContextAssessment!.ready}
                  contextErrors={searchContextAssessment!.errors}
                />

                <SeoKeywordMetricsPanel
                  projectId={selectedProject.id}
                  context={searchContextAssessment!.context}
                  contextReady={searchContextAssessment!.ready}
                  contextErrors={searchContextAssessment!.errors}
                  sources={sources}
                />
                <SeoResearchCandidatesPanel projectId={selectedProject.id} supabase={supabase} />

                <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gold" />
                    <h3 className="font-serif text-lg text-brown">Content brief</h3>
                    {briefId && <span className="ml-auto text-xs text-green-700">Saved</span>}
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-charcoal/50">A shared brief structure with a content-type-specific recommended format. No content is generated or published automatically.</p>
                  {prewritingAssessment && (
                    <section aria-labelledby="prewriting-heading" className="mb-5 rounded-brand border border-gold/20 bg-cream/40 p-4">
                      <h4 id="prewriting-heading" className="font-serif text-base text-brown">Search intent & pre-writing decision</h4>
                      <p className="mt-1 text-xs leading-relaxed text-charcoal/55">
                        Manual-first heuristic analysis of the project keyword or topic. This is not a live SERP result, provider metric, ranking prediction, or factual verification.
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Analyzed query</p>
                          <p className="mt-1 break-words text-sm text-charcoal">{prewritingAssessment.query || 'No keyword or topic entered'}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Heuristic intent</p>
                          <p className="mt-1 text-sm font-semibold text-brown">{prewritingAssessment.intentAnalysis.primaryIntent.replace('-', ' ')}</p>
                          <p className="mt-1 text-xs text-charcoal/55">Analyzer confidence: {prewritingAssessment.intentAnalysis.confidence}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-charcoal/70">{prewritingAssessment.intentAnalysis.explanation}</p>
                      {prewritingAssessment.intentAnalysis.signals.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {prewritingAssessment.intentAnalysis.signals.map((signal) => (
                            <span key={`${signal.intent}-${signal.phrase}`} className="rounded-full border border-gold/20 bg-white px-2 py-1 text-[11px] text-charcoal/65">
                              {signal.intent.replace('-', ' ')}: “{signal.phrase}”
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-3 rounded-brand border border-gold/15 bg-white p-3">
                        <p className="text-xs font-semibold text-brown">Content-type fit: {prewritingAssessment.contentTypeFit.fit}</p>
                        <p className="mt-1 text-xs leading-relaxed text-charcoal/60">{prewritingAssessment.contentTypeFit.rationale}</p>
                      </div>
                      <label className="mt-3 block text-xs text-charcoal/70">
                        Editor evidence-readiness assessment
                        <select
                          aria-label="Evidence readiness"
                          value={evidenceReadiness}
                          onChange={(event) => {
                            setEvidenceReadiness(event.target.value as EvidenceReadiness);
                            clearDecisionDraft();
                          }}
                          className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal"
                        >
                          <option value="not_reviewed">Not reviewed</option>
                          <option value="insufficient">Insufficient</option>
                          <option value="conflicting">Conflicting evidence</option>
                          <option value="adequate">Adequate after editor review</option>
                        </select>
                      </label>
                      <p className="mt-1 text-[11px] text-charcoal/45">
                        {sources.length} manually saved source reference(s). Source count does not determine evidence readiness; review the source content and select the assessment above.
                      </p>
                      <div className="mt-3 rounded-brand border border-gold/15 bg-white p-3">
                        <p className="text-xs font-semibold text-brown">Suggested next action: {prewritingAssessment.recommendation.replaceAll('_', ' ')}</p>
                        <form onSubmit={preparePrewritingDecision} className="mt-3 space-y-2">
                          <label className="block text-xs text-charcoal/70">
                            Editor-selected action
                            <select
                              aria-label="Selected action"
                              value={selectedPrewritingAction}
                              onChange={(event) => {
                                setSelectedPrewritingAction(event.target.value as PrewritingAction);
                                setPrewritingActionTouched(true);
                                clearDecisionDraft();
                              }}
                              className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal"
                            >
                              <option value="proceed">Proceed</option>
                              <option value="revise_target">Revise target / content type</option>
                              <option value="gather_more_evidence">Gather more evidence</option>
                              <option value="stop">Stop</option>
                            </select>
                          </label>
                          <label className="block text-xs text-charcoal/70">
                            Decision rationale
                            <textarea
                              required
                              maxLength={2000}
                              rows={2}
                              value={decisionRationale}
                              onChange={(event) => {
                                setDecisionRationale(event.target.value);
                                clearDecisionDraft();
                              }}
                              className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal"
                              placeholder="Explain the editorial decision."
                            />
                          </label>
                          {selectedPrewritingAction !== prewritingAssessment.recommendation && (
                            <label className="block text-xs text-charcoal/70">
                              Override reason (required)
                              <textarea
                                maxLength={2000}
                                rows={2}
                                value={overrideReason}
                                onChange={(event) => {
                                  setOverrideReason(event.target.value);
                                  clearDecisionDraft();
                                }}
                                className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal"
                                placeholder="Why is the editor choosing a different action?"
                              />
                            </label>
                          )}
                          <button type="submit" className="btn-secondary text-sm">Prepare decision record</button>
                        </form>
                        {decisionDraft && (
                          <div className="mt-3 rounded-brand border border-amber-200 bg-amber-50 p-3">
                            <p role="status" className="text-xs leading-relaxed text-amber-900">
                              Decision draft prepared for {decisionDraft.selectedAction.replaceAll('_', ' ')}. It is not saved until you choose the action below.
                            </p>
                            <button
                              type="button"
                              onClick={() => void savePrewritingDecision()}
                              disabled={savingDecision || !decisionSubmissionKey}
                              className="mt-3 btn-primary text-sm disabled:opacity-50"
                            >
                              {savingDecision ? 'Saving decision…' : 'Save decision to history'}
                            </button>
                          </div>
                        )}
                        <div className="mt-4 border-t border-gold/15 pt-3">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-brown">Saved decision history</h5>
                          {loadingDecisionHistory ? (
                            <p className="mt-2 text-xs text-charcoal/50">Loading saved decisions…</p>
                          ) : decisionHistory.length === 0 ? (
                            <p className="mt-2 text-xs text-charcoal/50">No saved decisions for this project yet.</p>
                          ) : (
                            <ol className="mt-2 space-y-2">
                              {decisionHistory.map((entry) => (
                                <li key={entry.id} className="rounded-brand border border-gold/15 bg-white p-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-brown">
                                      {entry.selected_action.replaceAll('_', ' ')}
                                      {entry.selected_action !== entry.recommended_action ? ' · editor override' : ''}
                                    </p>
                                    <time dateTime={entry.decided_at} className="text-[11px] text-charcoal/45">
                                      {new Date(entry.decided_at).toLocaleString()}
                                    </time>
                                  </div>
                                  <p className="mt-1 text-xs text-charcoal/65">
                                    {entry.intent.replaceAll('-', ' ')} · analyzer confidence: {entry.intent_confidence} · content fit: {entry.content_type_fit}
                                  </p>
                                  <p className="mt-2 text-xs leading-relaxed text-charcoal/75">{entry.rationale}</p>
                                  {entry.evidence_snapshot.length > 0 && (
                                    <div className="mt-2 rounded-brand bg-cream/60 p-2">
                                      <p className="text-[10px] font-semibold uppercase tracking-wide text-charcoal/50">
                                        Evidence captured with this decision ({entry.evidence_snapshot.length})
                                      </p>
                                      <ul className="mt-1 space-y-2">
                                        {entry.evidence_snapshot.map((source) => (
                                          <li key={source.source_id} className="text-[11px] leading-relaxed text-charcoal/65">
                                            <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-brown underline underline-offset-2">
                                              {source.title || source.url}
                                            </a>
                                            {source.publisher ? ` · ${source.publisher}` : ''}
                                            <span className="ml-1 text-charcoal/45">({source.verification_status.replaceAll('_', ' ')})</span>
                                            {source.evidence_excerpt && (
                                              <p className="mt-1 whitespace-pre-wrap text-charcoal/60">{source.evidence_excerpt}</p>
                                            )}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {entry.override_reason && (
                                    <p className="mt-1 text-xs leading-relaxed text-charcoal/60">Override reason: {entry.override_reason}</p>
                                  )}
                                  <p className="mt-2 text-[10px] text-charcoal/40">Saved by an editor account.</p>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-charcoal/45">
                        The heuristic analyzer does not fetch or estimate search-volume or keyword-difficulty values. Record source-backed metrics in the Keyword metrics panel; unavailable values remain null. Related terms and questions are not inferred from this heuristic.
                      </p>
                    </section>
                  )}
                  <form onSubmit={saveBrief} className="space-y-3">
                    <label className="block text-xs text-charcoal/60">
                      Search intent notes
                      <textarea rows={3} maxLength={3000} value={brief.searchIntent} onChange={(event) => setBrief((current) => ({ ...current, searchIntent: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
                    </label>
                    <label className="block text-xs text-charcoal/60">
                      Editor Confidence (brief)
                      <select value={brief.confidence} onChange={(event) => setBrief((current) => ({ ...current, confidence: event.target.value as ContentBrief['intent_confidence'] }))} className="mt-1 w-full rounded-brand border border-gold/20 bg-white px-3 py-2 text-sm text-charcoal">
                        <option value="not_assessed">Not assessed</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                      </select>
                    </label>
                    <label className="block text-xs text-charcoal/60">
                      Recommended format
                      <input maxLength={200} value={brief.format} onChange={(event) => setBrief((current) => ({ ...current, format: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
                    </label>
                    <label className="block text-xs text-charcoal/60">
                      Unique angle / value
                      <textarea rows={2} maxLength={5000} value={brief.uniqueAngle} onChange={(event) => setBrief((current) => ({ ...current, uniqueAngle: event.target.value }))} className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
                    </label>
                    <label className="block text-xs text-charcoal/60">
                      Outline — one heading per line
                      <textarea rows={5} value={brief.outline} onChange={(event) => setBrief((current) => ({ ...current, outline: event.target.value }))} placeholder="Overview\nKey details\nQuestions to answer" className="mt-1 w-full rounded-brand border border-gold/20 px-3 py-2 text-sm text-charcoal" />
                    </label>
                    <button type="submit" disabled={savingBrief || loadingDetails} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
                      <Save className="h-4 w-4" /> {savingBrief ? 'Saving…' : 'Save brief'}
                    </button>
                  </form>
                </section>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
