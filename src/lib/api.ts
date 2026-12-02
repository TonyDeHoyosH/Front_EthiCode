import type { Page, SessionResponse } from './types';
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string,
    public details: { field?: string; issue: string }[] = [], public requestId = '', public retryAfter?: number) {
    super(message); this.name = 'ApiError';
  }
}
type Options = { method?: string; body?: unknown; idempotencyKey?: string; signal?: AbortSignal; retryCsrf?: boolean };
export class EthicodeApi {
  private csrf = '';
  private refresh: Promise<SessionResponse> | null = null;
  onUnauthorized?: () => void;
  constructor(private base = '/api/v1') {}
  clearSession() { this.csrf = ''; }
  async request<T>(path: string, options: Options = {}): Promise<T> {
    const method = (options.method ?? 'GET').toUpperCase();
    const mutation = !['GET', 'HEAD'].includes(method);
    const headers: Record<string, string> = { Accept: 'application/json' };
    const body = ['POST', 'PUT', 'PATCH'].includes(method) ? JSON.stringify(options.body ?? {}) : undefined;
    if (body) headers['Content-Type'] = 'application/json';
    if (mutation && this.csrf) headers['X-CSRF-Token'] = this.csrf;
    if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    let response: Response;
    try { response = await fetch(this.base + path, { method, headers, body, credentials: 'same-origin', cache: 'no-store', signal: options.signal }); }
    catch (error) { if (error instanceof Error && error.name === 'AbortError') throw error; throw new ApiError(0, 'NETWORK', 'No se pudo contactar al servidor. Revisa tu conexión y vuelve a intentar.'); }
    const data = response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) {
      if (data?.code === 'CSRF_INVALID' && options.retryCsrf !== false && path !== '/auth/session') {
        if (!this.refresh) this.refresh = this.session().finally(() => { this.refresh = null; });
        await this.refresh; return this.request<T>(path, { ...options, retryCsrf: false });
      }
      if (response.status === 401 && !['/auth/login', '/auth/session', '/me/change-password'].includes(path)) { this.clearSession(); this.onUnauthorized?.(); }
      throw new ApiError(response.status, data?.code ?? 'HTTP_ERROR', data?.message ?? 'El servidor no pudo completar la solicitud. Verifica la configuración del backend.', data?.details ?? [], data?.requestId ?? '', response.headers.has('Retry-After') ? Number(response.headers.get('Retry-After')) : undefined);
    }
    if (response.status !== 204 && data === undefined) throw new ApiError(502, 'INVALID_RESPONSE', 'La API no devolvió JSON. Verifica el proxy /api/v1 y la dirección del backend.');
    return data as T;
  }
  get<T>(path: string, signal?: AbortSignal) { return this.request<T>(path, { signal }); }
  post<T>(path: string, body?: unknown, idempotencyKey?: string) { return this.request<T>(path, { method: 'POST', body, idempotencyKey }); }
  put<T>(path: string, body: unknown) { return this.request<T>(path, { method: 'PUT', body }); }
  patch<T>(path: string, body: unknown) { return this.request<T>(path, { method: 'PATCH', body }); }
  delete(path: string) { return this.request<void>(path, { method: 'DELETE' }); }
  async session() { const result = await this.get<SessionResponse>('/auth/session'); this.csrf = result.csrfToken; return result; }
  async login(email: string, password: string) { const result = await this.post<SessionResponse>('/auth/login', { email, password }); this.csrf = result.csrfToken; return result; }
  async logout() { await this.post('/auth/logout'); this.clearSession(); }
  async all<T>(path: string, signal?: AbortSignal): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; ; page++) {
      const result = await this.get<Page<T>>(`${path}${path.includes('?') ? '&' : '?'}page=${page}&pageSize=100`, signal);
      items.push(...result.items); if (items.length >= result.total || result.items.length === 0) return items;
    }
  }
  async downloadProgress(classId: string, studentId: string) {
    const response = await fetch(`${this.base}/classes/${encodeURIComponent(classId)}/progress/${encodeURIComponent(studentId)}/pdf`, { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) { if (response.status === 401) { this.clearSession(); this.onUnauthorized?.(); } const data = await response.json().catch(() => ({})); throw new ApiError(response.status, data.code ?? 'PDF_ERROR', data.message ?? 'No se pudo descargar el reporte.'); }
    return response.blob();
  }
}
export const api = new EthicodeApi();
export const query = (values: Record<string, string | undefined>) => {
  const params = new URLSearchParams(); Object.entries(values).forEach(([key, value]) => { if (value) params.set(key, value); }); return params.size ? `?${params}` : '';
};
