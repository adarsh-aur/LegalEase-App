import { useState, useRef, useEffect, useCallback } from 'react';
import {
  startBootstrap,
  getBootstrapJob,
  getManualManifest,
  uploadDataset,
} from '../../api/endpoints';
import { BootstrapJob, ManualDatasetItem } from '../../api/types';
import { useSessionStore } from '../../state/session';
import { getSetupStatus } from '../../api/endpoints';

export function useBootstrap() {
  const [activeJob, setActiveJob] = useState<BootstrapJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<ManualDatasetItem[]>([]);
  const [manifestLoading, setManifestLoading] = useState(false);

  const pollTimer = useRef<any>(null);
  const setServerStatus = useSessionStore((s) => s.setServerStatus);

  const fetchManifest = useCallback(async () => {
    setManifestLoading(true);
    try {
      const res = await getManualManifest();
      setManifest(res.datasets || []);
    } catch {
      // Ignore if offline
    } finally {
      setManifestLoading(false);
    }
  }, []);

  const stopPolling = useCallback(() => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  }, []);

  const pollJob = useCallback(
    (jobId: string) => {
      stopPolling();
      pollTimer.current = setInterval(async () => {
        try {
          const job = await getBootstrapJob(jobId);
          setActiveJob(job);

          if (job.status === 'succeeded' || job.status === 'partial' || job.status === 'failed') {
            stopPolling();
            // Refresh setup status so KB banner clears
            const setup = await getSetupStatus().catch(() => null);
            if (setup) {
              setServerStatus(setup, true);
            }
          }
        } catch (err: any) {
          stopPolling();
          setError(err.message || 'Error tracking setup job');
        }
      }, 2000);
    },
    [stopPolling, setServerStatus]
  );

  const triggerBootstrap = useCallback(
    async (params?: { max_case_chunks?: number }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await startBootstrap(params);
        pollJob(res.job_id);
      } catch (err: any) {
        if (err.status === 409) {
          // Attached to existing job
          setError('A setup job is already running on the server.');
        } else {
          setError(err.message || 'Failed to start setup job');
        }
      } finally {
        setLoading(false);
      }
    },
    [pollJob]
  );

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  return {
    activeJob,
    loading,
    error,
    manifest,
    manifestLoading,
    fetchManifest,
    triggerBootstrap,
  };
}
