export type Lang = 'en' | 'hi' | 'bn' | 'mr' | 'kn' | 'ml';

export type Verification = {
  status: 'VERIFIED' | 'UNVERIFIED';
  integrity_ok?: boolean;
  provenance?: {
    source_repo: string;
    revision: string;
    row_ref?: string;
  };
  corroborated_by?: string[];
};

export type SourceItem = {
  kind: 'article' | 'case';
  record_id: string;
  article_no?: string;
  case_title?: string;
  title?: string;
  excerpt: string;
  source_repo: string;
  revision: string;
  score?: number;
  verification?: Verification;
};

export type SchemaA = {
  issue_summary: string;
  applicable_articles: {
    article_no: string;
    relevance: string;
    supports_user: boolean;
  }[];
  rights_analysis: string;
  limitations: string;
  confidence: 'high' | 'medium' | 'low';
};

export type SchemaB = {
  cases_cited: {
    case_title: string;
    year: number;
    holding: string;
    relevance: string;
  }[];
  revalidated_conclusion: string;
  suggested_next_steps: string[];
  limitations: string;
  confidence: 'high' | 'medium' | 'low';
};

export type Analysis = {
  analysis_id: string;
  status: 'OK' | 'NO_VERIFIED_CONTEXT' | 'LLM_KEY_NOT_SET';
  timestamp: string;
  user_id: string;
  input_lang: Lang;
  output_lang: Lang;
  reply_lang: Lang;
  lang_detection?: {
    language: Lang;
    confidence: number;
    method: string;
  };
  lang_fallback?: boolean;
  original_text?: string;
  english_text?: string;
  constitutional: null | SchemaA;
  precedent: null | SchemaB;
  final_guidance_en?: string;
  final_guidance_localized: string;
  sources: SourceItem[];
  verification_report: {
    all_verified: boolean;
    dropped_items: number;
    unverified_mentions: string[];
  };
  currency_notice?: string;
  disclaimer: string;
  disclaimer_localized?: string;
  metadata_id?: string;
  message_localized?: string;
  key_needed?: string;
};

export type VoiceAnalyze =
  | (Analysis & {
      transcript: string;
      stt: {
        model: string;
        needs_confirmation: boolean;
      };
      spoken: null | {
        audio_id: string;
        audio_url: string;
        voice_id: string;
        lang: Lang;
      };
      client_tts_required?: boolean;
    })
  | {
      status: 'NEEDS_CONFIRMATION';
      transcript: string;
      transcript_id: string;
      detected_language: Lang;
    };

export type ConstitutionHit = {
  record_id: string;
  article_no: string;
  title: string;
  part?: string;
  text: string;
  score: number;
  verification: Verification;
};

export type CaseHit = {
  record_id: string;
  case_title: string;
  year: number;
  court: string;
  text: string;
  score: number;
  verification: Verification;
};

export type Voice = {
  voice_id: string;
  lang: Lang;
  name: string;
  gender?: string;
  engine: string;
  commercial_ok: boolean;
  available: boolean;
  sample_url: string;
};

export type Prefs = {
  user_id: string;
  voice_by_lang: Partial<Record<Lang, string>>;
  speaking_rate: number;
  voice_output_enabled: boolean;
  auto_play: boolean;
  default_lang: Lang;
  consent_to_store: boolean;
  store_original_text: boolean;
};

export type HealthStatus = {
  status: string;
  version: string;
  models_selected: boolean;
  datasets_ready: boolean;
  tts_ready: Partial<Record<Lang, boolean>>;
  keys_configured?: {
    groq: boolean;
    hf: boolean;
  };
};

export type SetupStatus = {
  keys: {
    GROQ_API_KEY: 'set' | 'not_set';
    HF_TOKEN?: 'set' | 'not_set';
    KAGGLE_KEY?: 'set' | 'not_set';
  };
  features: {
    llm?: { available: boolean; needs_key?: string };
    stt?: { available: boolean; needs_key?: string };
    tts_server?: { available: boolean; needs_key?: string };
    search_verified?: { available: boolean };
    constitution_lookup?: { available: boolean };
    voice_input_server?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    legal_reasoning?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    translation?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    search_verify?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    tts_client?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    metadata?: { available: boolean | 'client_side' | 'full' | 'partial'; reason?: string | null };
    [key: string]: any;
  };
  kb: {
    ready: boolean;
    constitution_rows?: number;
    case_chunks?: number;
  };
};

export type BootstrapJob = {
  job_id: string;
  status: 'pending' | 'running' | 'succeeded' | 'partial' | 'failed';
  progress: number;
  message?: string;
  steps: {
    name: string;
    status: 'pending' | 'running' | 'succeeded' | 'skipped' | 'failed' | 'needs_manual';
    detail?: string;
  }[];
};

export type ManualDatasetItem = {
  dataset_id: string;
  name: string;
  kind: 'constitution' | 'cases';
  url: string;
  present: boolean;
  filename: string;
};

export type SpokenCommandResult = {
  intent:
    | 'READ_AGAIN'
    | 'STOP'
    | 'SLOWER'
    | 'FASTER'
    | 'CHANGE_VOICE'
    | 'GENERATE_RECEIPT'
    | 'NEW_QUESTION'
    | 'HELP'
    | 'LEGAL_QUERY'
    | 'UNKNOWN';
  transcript: string;
  slots?: {
    gender?: string;
    name?: string;
    rate_change?: number;
  };
  action_result?: {
    speaking_rate?: number;
    new_question_text?: string;
    follow_up_question?: string;
  };
  spoken_ack_audio_url?: string;
  spoken_ack_text?: string;
};
