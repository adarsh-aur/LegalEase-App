import { create } from 'zustand';
import { Analysis, VoiceAnalyze } from '../api/types';

export interface HistoryItem {
  analysis_id: string;
  timestamp: string;
  reply_lang: string;
  summary: string;
}

export interface BriefItem {
  id: string;
  kind: 'article' | 'case';
  title: string;
  citation: string;
  excerpt: string;
  provenance: string;
  dataset_as_of?: string;
}

interface SessionState {
  currentAnalysis: (Analysis | VoiceAnalyze) | null;
  setCurrentAnalysis: (analysis: (Analysis | VoiceAnalyze) | null) => void;

  history: HistoryItem[];
  addHistoryItem: (item: HistoryItem) => void;
  removeHistoryItem: (analysisId: string) => void;
  clearHistory: () => void;

  briefItems: BriefItem[];
  addBriefItem: (item: BriefItem) => void;
  removeBriefItem: (id: string) => void;
  clearBrief: () => void;

  dismissedBanners: string[];
  dismissBanner: (bannerId: string) => void;

  serverHealthy: boolean | null;
  serverStatus: any | null;
  setServerStatus: (status: any, healthy: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentAnalysis: null,
  setCurrentAnalysis: (analysis) => set({ currentAnalysis: analysis }),

  history: [],
  addHistoryItem: (item) =>
    set((state) => {
      const filtered = state.history.filter((h) => h.analysis_id !== item.analysis_id);
      return { history: [item, ...filtered].slice(0, 20) };
    }),
  removeHistoryItem: (analysisId) =>
    set((state) => ({ history: state.history.filter((h) => h.analysis_id !== analysisId) })),
  clearHistory: () => set({ history: [] }),

  briefItems: [],
  addBriefItem: (item) =>
    set((state) => {
      if (state.briefItems.some((b) => b.id === item.id)) return state;
      return { briefItems: [...state.briefItems, item] };
    }),
  removeBriefItem: (id) =>
    set((state) => ({ briefItems: state.briefItems.filter((b) => b.id !== id) })),
  clearBrief: () => set({ briefItems: [] }),

  dismissedBanners: [],
  dismissBanner: (bannerId) =>
    set((state) => ({ dismissedBanners: [...state.dismissedBanners, bannerId] })),

  serverHealthy: null,
  serverStatus: null,
  setServerStatus: (status, healthy) => set({ serverStatus: status, serverHealthy: healthy }),
}));
