import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { useSettingsStore } from '../state/settings';
import { ApiError } from './errors';

const CLIENT_VERSION = 'legalease-mobile/1.0.0';

export function defaultBaseUrl(): string {
  const env = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (env && env.trim()) return env.trim();
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, port, origin } = window.location;
    const devPorts = ['8081', '19006', '3000']; // Expo web dev server / nginx-only container
    return devPorts.includes(port) ? `${protocol}//${hostname}:8000` : origin; // else same-origin (FastAPI/Worker)
  }
  if (Platform.OS === 'android' && !Device.isDevice) return 'http://10.0.2.2:8000';
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any).manifest?.debuggerHost;
  const host = hostUri ? hostUri.split(':')[0] : null;
  return host ? `http://${host}:8000` : 'http://127.0.0.1:8000';
}

export function getActiveBaseUrl(): string {
  const override = useSettingsStore.getState().serverUrlOverride;
  if (override && override.trim().length > 0) {
    return override.trim().replace(/\/+$/, '');
  }
  return defaultBaseUrl().replace(/\/+$/, '');
}

export function resolveUrl(u?: string | null): string {
  if (!u) return '';
  if (u.startsWith('/')) return `${getActiveBaseUrl()}${u}`;
  return fixHost(u);
}

/**
 * Replaces loopback host (127.0.0.1 / localhost) in absolute URLs returned by server
 * with the active BASE host when BASE is remote (§7.4)
 */
export function fixHost(url: string, baseUrl?: string): string {
  if (!url) return url;
  const base = baseUrl || getActiveBaseUrl();
  try {
    const parsedUrl = new URL(url);
    const parsedBase = new URL(base);

    const isLoopback =
      parsedUrl.hostname === '127.0.0.1' ||
      parsedUrl.hostname === 'localhost' ||
      parsedUrl.hostname === '0.0.0.0';

    const isBaseRemote =
      parsedBase.hostname !== '127.0.0.1' &&
      parsedBase.hostname !== 'localhost' &&
      parsedBase.hostname !== '0.0.0.0';

    if (isLoopback && isBaseRemote) {
      parsedUrl.protocol = parsedBase.protocol;
      parsedUrl.hostname = parsedBase.hostname;
      parsedUrl.port = parsedBase.port;
      return parsedUrl.toString();
    }
  } catch {
    // If not a valid absolute URL, return as-is
  }
  return url;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  timeoutMs?: number;
  isFormData?: boolean;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = getActiveBaseUrl();
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : '/' + path}`;
  const method = options.method || 'GET';
  const timeoutMs = options.timeoutMs ?? (method === 'GET' ? 10000 : 60000);

  const execute = async (): Promise<Response> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      'X-Client': CLIENT_VERSION,
      ...(options.headers || {}),
    };

    let bodyData: any = options.body;

    if (!options.isFormData && bodyData && typeof bodyData === 'object') {
      headers['Content-Type'] = 'application/json';
      bodyData = JSON.stringify(bodyData);
    }
    // When isFormData is true, do NOT set Content-Type so boundary is set automatically by RN (§7.1)

    const startTime = Date.now();
    try {
      const res = await fetch(url, {
        method,
        headers,
        body: bodyData,
        signal: controller.signal,
      });
      const ms = Date.now() - startTime;
      const reqId = res.headers.get('x-request-id') || undefined;

      // Safe dev-only logging (never bodies)
      if (__DEV__) {
        console.log(`[API] ${method} ${path} ${res.status} ${ms}ms ${reqId || ''}`);
      }

      return res;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  let response: Response;
  try {
    response = await execute();
  } catch (err: any) {
    // GET retries once on network error (§7.1)
    if (method === 'GET') {
      try {
        response = await execute();
      } catch (retryErr: any) {
        throw new ApiError({
          status: 0,
          code: retryErr.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR',
          message: retryErr.name === 'AbortError' ? 'Request timed out' : 'Network request failed',
        });
      }
    } else {
      throw new ApiError({
        status: 0,
        code: err.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: err.name === 'AbortError' ? 'Request timed out' : 'Network request failed',
      });
    }
  }

  const requestId = response.headers.get('x-request-id') || undefined;

  if (!response.ok) {
    let errorJson: any = null;
    try {
      errorJson = await response.json();
    } catch {
      // Non-JSON error
    }

    const body = errorJson ?? {};
    const raw = body.error ?? body.detail ?? body;
    let code = `HTTP_${response.status}`;
    let message = `Request failed with status ${response.status}`;
    let det: any = {};
    if (Array.isArray(raw)) { // FastAPI/pydantic validation error
      code = 'VALIDATION_ERROR';
      message = raw.map((e: any) => e?.msg).filter(Boolean).join('; ') || message;
    } else if (typeof raw === 'string') { // Worker style {detail:"..."}
      message = raw;
    } else if (raw && typeof raw === 'object') { // {code,message,needs,...}
      det = raw;
      code = raw.code || code;
      message = raw.message || message;
    }
    throw new ApiError({
      status: response.status,
      code,
      message,
      needs: det.needs,
      fallback: det.fallback,
      clientTtsRequired: det.client_tts_required ?? body.client_tts_required,
      requestId,
    });
  }

  // Handle binary / empty responses
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}
