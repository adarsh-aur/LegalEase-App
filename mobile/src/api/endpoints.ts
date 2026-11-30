import { request, getActiveBaseUrl, resolveUrl } from './client';
import {
  normalizeSetupStatus,
  normalizeHealth,
  normalizeIngestStatus,
  normalizeMetadataList,
  normalizeDelete,
  normalizeSearch,
  normalizeVerifyArticle,
  normalizeVerifyCase,
  normalizeVerifyCitations,
} from './normalize';
import {
  HealthStatus,
  SetupStatus,
  BootstrapJob,
  ManualDatasetItem,
  Lang,
  Analysis,
  VoiceAnalyze,
  SpokenCommandResult,
  ConstitutionHit,
  CaseHit,
  Voice,
  Prefs,
} from './types';

// #1 GET /health
export async function getHealth(): Promise<HealthStatus> {
  const res = await request<HealthStatus>('/health', { method: 'GET', timeoutMs: 5000 });
  return normalizeHealth(res);
}

// #49 GET /setup/status
export async function getSetupStatus(): Promise<SetupStatus> {
  const res = await request<SetupStatus>('/setup/status', { method: 'GET', timeoutMs: 8000 });
  return normalizeSetupStatus(res);
}

// #50 POST /setup/bootstrap
export async function startBootstrap(params?: {
  max_case_chunks?: number;
  max_constitution_rows?: number | null;
  select_models?: string;
}): Promise<{ job_id: string; poll_url: string }> {
  return request<{ job_id: string; poll_url: string }>('/setup/bootstrap', {
    method: 'POST',
    body: params || { max_case_chunks: 2000, max_constitution_rows: null, select_models: 'auto' },
    timeoutMs: 15000,
  });
}

// #51 GET /setup/jobs/{job_id}
export async function getBootstrapJob(jobId: string): Promise<BootstrapJob> {
  return request<BootstrapJob>(`/setup/jobs/${jobId}`, { method: 'GET', timeoutMs: 8000 });
}

// #52 GET /datasets/manual-manifest
export async function getManualManifest(): Promise<{ datasets: ManualDatasetItem[] }> {
  return request<{ datasets: ManualDatasetItem[] }>('/datasets/manual-manifest', {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #54 POST /ingest/upload
export async function uploadDataset(formData: FormData): Promise<{
  dataset_id: string;
  chunks_added: number;
  integrity_ok: boolean;
}> {
  return request<{ dataset_id: string; chunks_added: number; integrity_ok: boolean }>(
    '/ingest/upload',
    {
      method: 'POST',
      body: formData,
      isFormData: true,
      timeoutMs: 60000,
    }
  );
}

// #23 GET /languages
export async function getLanguages(): Promise<{
  languages: { code: Lang; name: string; native_name: string; stt: boolean; tts: boolean }[];
}> {
  return request<{
    languages: { code: Lang; name: string; native_name: string; stt: boolean; tts: boolean }[];
  }>('/languages', { method: 'GET', timeoutMs: 8000 });
}

// #13 POST /transcribe
export async function transcribeAudio(formData: FormData): Promise<{
  text: string;
  language: Lang;
  confidence: number;
  needs_confirmation: boolean;
  transcript_id?: string;
}> {
  return request<{
    text: string;
    language: Lang;
    confidence: number;
    needs_confirmation: boolean;
    transcript_id?: string;
  }>('/transcribe', {
    method: 'POST',
    body: formData,
    isFormData: true,
    timeoutMs: 30000,
  });
}

// #20 POST /analyze-issue
export async function analyzeIssue(payload: {
  user_id: string;
  text?: string;
  transcript_id?: string;
  input_lang?: string;
  output_lang?: string;
  consent_to_store?: boolean;
}): Promise<Analysis> {
  return request<Analysis>('/analyze-issue', {
    method: 'POST',
    body: {
      input_lang: 'auto',
      output_lang: 'same',
      ...payload,
    },
    timeoutMs: 90000,
  });
}

// #39 POST /voice/analyze
export async function voiceAnalyze(formData: FormData): Promise<VoiceAnalyze> {
  const res = await request<VoiceAnalyze>('/voice/analyze', {
    method: 'POST',
    body: formData,
    isFormData: true,
    timeoutMs: 90000,
  });
  if ((res as any)?.spoken?.audio_url) (res as any).spoken.audio_url = resolveUrl((res as any).spoken.audio_url);
  return res;
}

// #38 POST /voice/command
export async function sendVoiceCommand(formData: FormData): Promise<SpokenCommandResult> {
  const res = await request<SpokenCommandResult>('/voice/command', {
    method: 'POST',
    body: formData,
    isFormData: true,
    timeoutMs: 25000,
  });
  if (res?.spoken_ack_audio_url) res.spoken_ack_audio_url = resolveUrl(res.spoken_ack_audio_url);
  return res;
}

// #25 POST /search/constitution
export async function searchConstitution(payload: {
  query: string;
  lang?: string;
  mode?: 'hybrid' | 'exact' | 'semantic';
  top_k?: number;
  min_score?: number;
  verified_only?: boolean;
}): Promise<{ results: ConstitutionHit[]; total: number; dataset_as_of?: string }> {
  const res = await request<any>(
    '/search/constitution',
    {
      method: 'POST',
      body: {
        lang: 'auto',
        mode: 'hybrid',
        top_k: 10,
        min_score: 0.45,
        verified_only: true,
        ...payload,
      },
      timeoutMs: 20000,
    }
  );
  return normalizeSearch<ConstitutionHit>(res);
}

// #26 POST /search/cases
export async function searchCases(payload: {
  query: string;
  lang?: string;
  mode?: 'hybrid' | 'exact' | 'semantic';
  top_k?: number;
  articles?: string[];
  min_score?: number;
  verified_only?: boolean;
}): Promise<{
  results: CaseHit[];
  total: number;
  dropped_unverified?: number;
  dataset_as_of?: string;
}> {
  const res = await request<any>('/search/cases', {
    method: 'POST',
    body: {
      lang: 'auto',
      mode: 'hybrid',
      top_k: 10,
      min_score: 0.45,
      verified_only: true,
      ...payload,
    },
    timeoutMs: 20000,
  });
  return normalizeSearch<CaseHit>(res);
}

// #27 GET /constitution/articles/{article_no}
export async function getConstitutionArticle(articleNo: string): Promise<ConstitutionHit> {
  return request<ConstitutionHit>(`/constitution/articles/${encodeURIComponent(articleNo)}`, {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #28 GET /cases/{record_id}
export async function getCaseRecord(recordId: string): Promise<CaseHit> {
  return request<CaseHit>(`/cases/${encodeURIComponent(recordId)}`, {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #29 POST /verify/article
export async function verifyArticle(payload: {
  article_no: string;
  claimed_text?: string;
}): Promise<{
  exists: boolean;
  article_no: string;
  title?: string;
  is_verbatim?: boolean;
  similarity?: number;
  closest_text?: string;
}> {
  const res = await request<any>('/verify/article', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
  return normalizeVerifyArticle(res);
}

// #30 POST /verify/case
export async function verifyCase(payload: {
  case_title: string;
  year?: number;
  claimed_text?: string;
}): Promise<{
  exists: boolean;
  matches: {
    record_id: string;
    case_title: string;
    year: number;
    similarity: number;
    verbatim: boolean;
    closest_text: string;
  }[];
}> {
  const res = await request<any>('/verify/case', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
  return normalizeVerifyCase(res);
}

// #31 POST /verify/citations
export async function verifyCitations(text: string): Promise<{
  all_verified: boolean;
  checked_count: number;
  articles: { article_no: string; verified: boolean; title?: string }[];
  unverified_mentions: string[];
}> {
  const res = await request<any>('/verify/citations', {
    method: 'POST',
    body: { text },
    timeoutMs: 20000,
  });
  return normalizeVerifyCitations(res);
}

// #32 GET /voices?lang={code}
export async function getVoices(lang: Lang): Promise<{ voices: Voice[] }> {
  return request<{ voices: Voice[] }>(`/voices?lang=${lang}`, {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #33 Voice sample URL
export function getVoiceSampleUrl(voiceId: string): string {
  const base = getActiveBaseUrl();
  return `${base}/voices/${encodeURIComponent(voiceId)}/sample`;
}

// #34 GET /users/{user_id}/preferences
export async function getUserPreferences(userId: string): Promise<Prefs> {
  return request<Prefs>(`/users/${encodeURIComponent(userId)}/preferences`, {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #35 PUT /users/{user_id}/preferences
export async function updateUserPreferences(
  userId: string,
  prefs: Partial<Prefs>
): Promise<Prefs> {
  return request<Prefs>(`/users/${encodeURIComponent(userId)}/preferences`, {
    method: 'PUT',
    body: prefs,
    timeoutMs: 10000,
  });
}

// #36 POST /tts
export async function requestTts(payload: {
  text: string;
  lang: string;
  user_id: string;
  voice_id?: string;
  format?: 'wav' | 'mp3';
  speaking_rate?: number;
}): Promise<{ audio_id: string; audio_url: string; expires_at: string }> {
  const res = await request<{ audio_id: string; audio_url: string; expires_at: string }>(
    '/tts',
    {
      method: 'POST',
      body: { format: 'wav', ...payload },
      timeoutMs: 30000,
    }
  );
  return {
    ...res,
    audio_url: resolveUrl(res.audio_url),
  };
}

// #37 Audio URL helper
export function getAudioUrl(audioId: string): string {
  const base = getActiveBaseUrl();
  return `${base}/audio/${encodeURIComponent(audioId)}`;
}

// #21 POST /receipt
export async function createReceipt(analysisId: string): Promise<{
  receipt_id: string;
  download_url: string;
}> {
  const res = await request<{ receipt_id: string; download_url: string }>('/receipt', {
    method: 'POST',
    body: { analysis_id: analysisId },
    timeoutMs: 30000,
  });
  return {
    ...res,
    download_url: resolveUrl(res.download_url),
  };
}

// #22 Receipt Download URL helper
export function getReceiptDownloadUrl(receiptId: string): string {
  const base = getActiveBaseUrl();
  return `${base}/receipt/${encodeURIComponent(receiptId)}/download`;
}

// #45 GET /analyses/{analysis_id}
export async function getAnalysis(analysisId: string): Promise<Analysis> {
  return request<Analysis>(`/analyses/${encodeURIComponent(analysisId)}`, {
    method: 'GET',
    timeoutMs: 15000,
  });
}

// #44 GET /metadata?user_id={uid}&limit=20
export async function getUserMetadata(
  userId: string,
  limit: number = 20
): Promise<{
  items: {
    metadata_id: string;
    english_summary: string;
    topic_category: string;
    detected_language_name_en: string;
    timestamp: string;
  }[];
}> {
  const res = await request<any>(
    `/metadata?user_id=${encodeURIComponent(userId)}&limit=${limit}`,
    {
      method: 'GET',
      timeoutMs: 10000,
    }
  );
  return normalizeMetadataList(res);
}

// #43 GET /metadata/{metadata_id}
export async function getMetadataDetail(metadataId: string): Promise<any> {
  return request<any>(`/metadata/${encodeURIComponent(metadataId)}`, {
    method: 'GET',
    timeoutMs: 8000,
  });
}

// #47 DELETE /users/{user_id}/data
export async function deleteUserData(userId: string): Promise<{
  deleted: boolean;
  metadata_records_deleted: number;
  analyses_deleted: number;
  audio_files_deleted: number;
}> {
  const res = await request<any>(`/users/${encodeURIComponent(userId)}/data`, {
    method: 'DELETE',
    timeoutMs: 15000,
  });
  return normalizeDelete(res);
}

// Diagnostics (#2, #3, #12, #41)
export async function getComplianceAllowlist(): Promise<any> {
  return request<any>('/compliance/allowlist', { method: 'GET', timeoutMs: 5000 });
}

export async function getComplianceReport(): Promise<{
  violations: any[];
  allowed_calls_count: number;
}> {
  return request<{ violations: any[]; allowed_calls_count: number }>('/compliance/report', {
    method: 'GET',
    timeoutMs: 5000,
  });
}

export async function getIngestStatus(): Promise<{
  constitution_rows: number;
  case_chunks: number;
  vector_count: number;
}> {
  const res = await request<any>('/ingest/status', { method: 'GET', timeoutMs: 5000 });
  return normalizeIngestStatus(res);
}

export async function getSelectedTts(): Promise<any> {
  return request<any>('/tts/selected', { method: 'GET', timeoutMs: 5000 });
}

// Conversation Multi-turn Discussion (#ChatTurn)
export interface ChatTurnPayload {
  session_id: string;
  user_id: string;
  message: string;
  lang?: string;
}

export interface ChatTurnResponse {
  session_id: string;
  user_id: string;
  turn_index: number;
  lang: string;
  empathy_line: string;
  key_point: string;
  ways_forward: Array<{ tag: string; text: string; authority?: string }>;
  clarifying_question?: string;
  quick_replies: string[];
  spoken_summary: string;
  spoken_sentence_count: number;
  remembered_facts: string[];
  is_emergency: boolean;
  emergency_contact?: string;
  disclaimer: string;
}

export async function sendChatTurn(payload: ChatTurnPayload): Promise<ChatTurnResponse> {
  return request<ChatTurnResponse>('/chat/turn', {
    method: 'POST',
    body: payload,
    timeoutMs: 25000,
  });
}

// Lawyer Directory & Authentication (#Lawyers)
export interface LawyerAuthResponse {
  success: boolean;
  token?: string;
  lawyer: {
    lawyer_id: string;
    full_name: string;
    email: string;
    bar_enrollment_no: string;
    state_bar_council: string;
    year_of_enrollment?: string;
    primary_practice_area?: string;
    primary_court?: string;
    contact_phone?: string;
    bio?: string;
  };
}

export async function registerLawyer(payload: any): Promise<LawyerAuthResponse> {
  return request<LawyerAuthResponse>('/lawyers/register', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
}

export async function loginLawyer(payload: { email: string; password: string }): Promise<LawyerAuthResponse> {
  return request<LawyerAuthResponse>('/lawyers/login', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
}

export async function logoutLawyer(): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>('/lawyers/logout', {
    method: 'POST',
    timeoutMs: 5000,
  });
}

export async function searchLawyers(query: string): Promise<{ results: any[] }> {
  return request<{ results: any[] }>(`/lawyers/search?q=${encodeURIComponent(query)}`, {
    method: 'GET',
    timeoutMs: 10000,
  });
}

// Legal Brief Draft Exporter (Indian Legal Documents Standard)
export interface LegalDraftDocument {
  doc_id: string;
  document_title: string;
  document_type: string;
  document_jurisdiction: string;
  issuing_authority: string;
  issue_date: string;
  short_description: string;
  text: string;
}
export type KanoonGPTDocument = LegalDraftDocument;

export async function exportBriefDraft(payload: {
  title?: string;
  issue?: string;
  notes?: string;
  ai_analysis?: string;
  authorities?: any[];
  state?: string;
  jurisdiction?: string;
  issuing_authority?: string;
  document_type?: string;
  as_file?: boolean;
}): Promise<LegalDraftDocument> {
  return request<LegalDraftDocument>('/brief/draft', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });
}
export const exportBriefDraftKanoonGPT = exportBriefDraft;

export async function exportBriefDraftPdf(payload: {
  title?: string;
  issue?: string;
  notes?: string;
  ai_analysis?: string;
  authorities?: any[];
  state?: string;
  jurisdiction?: string;
  issuing_authority?: string;
  document_type?: string;
}): Promise<Blob> {
  const base = getActiveBaseUrl();
  const res = await fetch(`${base}/brief/draft-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client': 'web' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Draft PDF export failed (HTTP ${res.status})`);
  }
  return res.blob();
}


