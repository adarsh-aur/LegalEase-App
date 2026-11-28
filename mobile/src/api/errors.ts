export interface ApiErrorDetails {
  status: number;
  code: string;
  message: string;
  needs?: string;
  fallback?: boolean;
  clientTtsRequired?: boolean;
  requestId?: string;
}

export class ApiError extends Error {
  public status: number;
  public code: string;
  public needs?: string;
  public fallback?: boolean;
  public clientTtsRequired?: boolean;
  public requestId?: string;

  constructor(details: ApiErrorDetails) {
    super(details.message || `API Error: ${details.code} (${details.status})`);
    this.name = 'ApiError';
    this.status = details.status;
    this.code = details.code || 'UNKNOWN';
    this.needs = details.needs;
    this.fallback = details.fallback;
    this.clientTtsRequired = details.clientTtsRequired;
    this.requestId = details.requestId;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
