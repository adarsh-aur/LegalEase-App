import type { SetupStatus, HealthStatus } from './types';

const num = (v: any, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function normalizeSetupStatus(r: any): SetupStatus {
  const k = r?.keys ?? {};
  const set = (v: any) => (v === 'set' ? 'set' : 'not_set');
  return {
    ...r,
    keys: {
      GROQ_API_KEY: set(k.GROQ_API_KEY ?? k.groq ?? r?.groq_api_key),
      HF_TOKEN: set(k.HF_TOKEN ?? k.hf ?? r?.hf_token),
      KAGGLE_KEY: set(k.KAGGLE_KEY ?? k.KAGGLE ?? k.kaggle ?? r?.kaggle_credentials),
    },
    kb: {
      // unknown kb => do not trigger the "knowledge base empty" banner
      ready: r?.kb ? Boolean(r.kb.ready) : true,
      constitution_rows: r?.kb?.constitution_rows ?? r?.kb?.constitution_records,
      case_chunks: r?.kb?.case_chunks ?? r?.kb?.case_records,
    },
  } as SetupStatus;
}

export function normalizeHealth(r: any): HealthStatus {
  return {
    ...r,
    status: r?.status ?? 'unknown',
    version: r?.version ?? '',
    models_selected: r?.models_selected ?? true,
    datasets_ready: r?.datasets_ready ?? (r?.record_store?.constitution_records ?? 0) > 0,
    tts_ready: r?.tts_ready ?? {},
    keys_configured: r?.keys_configured ?? { groq: Boolean(r?.groq_key_present), hf: false },
  } as HealthStatus;
}

export function normalizeIngestStatus(r: any) {
  if (r?.constitution_rows !== undefined) return r;
  return {
    constitution_rows: num(r?.constitution_db?.records),
    case_chunks: num(r?.cases_db?.records),
    vector_count: num(r?.constitution_db?.count) + num(r?.cases_db?.count),
  };
}

export function normalizeMetadataList(r: any) {
  const rows: any[] = r?.items ?? r?.records ?? [];
  return {
    items: rows.map((m) => ({
      metadata_id: m.metadata_id ?? m.id,
      english_summary: m.english_summary ?? '',
      topic_category: m.topic_category ?? 'other',
      detected_language_name_en: m.detected_language_name_en ?? m.detected_language ?? '',
      timestamp: m.timestamp ?? m.created_at ?? '',
    })),
  };
}

export function normalizeDelete(r: any) {
  const d = r?.deleted;
  const o = d && typeof d === 'object' ? d : r ?? {};
  return {
    deleted: Boolean(d),
    metadata_records_deleted: num(o.metadata_records_deleted ?? o.metadata_records ?? o.metadata ?? o.count),
    analyses_deleted: num(o.analyses_deleted ?? o.analyses),
    audio_files_deleted: num(o.audio_files_deleted ?? o.audio_files ?? o.audio),
  };
}

export function normalizeSearch<T>(r: any): { results: T[]; total: number; dropped_unverified?: number; dataset_as_of?: string } {
  const results: T[] = r?.results ?? [];
  return { ...r, results, total: r?.total ?? r?.count ?? results.length };
}

export function normalizeVerifyArticle(r: any) {
  const q = r?.quote_match ?? {};
  return {
    exists: Boolean(r?.exists),
    article_no: r?.article_no,
    title: r?.title,
    is_verbatim: r?.is_verbatim ?? (q.checked ? Boolean(q.verbatim) : undefined),
    similarity: r?.similarity ?? (q.checked ? q.similarity : undefined),
    closest_text: r?.closest_text ?? q.closest_text ?? undefined,
  };
}

export function normalizeVerifyCase(r: any) {
  const qm = r?.quote_match ?? {};
  return {
    exists: Boolean(r?.exists),
    matches: (r?.matches ?? []).map((m: any) => ({
      record_id: m.record_id,
      case_title: m.case_title,
      year: m.year,
      similarity: m.similarity ?? 0,
      verbatim: m.verbatim ?? (qm.checked ? Boolean(qm.verbatim) : false),
      closest_text: m.closest_text ?? m.record?.text?.slice(0, 300) ?? '',
    })),
  };
}

export function normalizeVerifyCitations(r: any) {
  const articles = (r?.articles ?? []).map((a: any) => ({
    article_no: a.article_no,
    verified: a.verified ?? a.status === 'VERIFIED',
    title: a.title,
  }));
  return {
    all_verified: Boolean(r?.all_verified),
    checked_count: r?.checked_count ?? articles.length,
    articles,
    unverified_mentions: r?.unverified_mentions ?? [],
  };
}
