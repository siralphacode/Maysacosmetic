export interface Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: { changes: number; last_row_id?: number };
}
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<Result<T>>;
  run(): Promise<Result>;
}
export interface Database {
  prepare(sql: string): Statement;
  batch<T = Record<string, unknown>>(
    statements: Statement[],
  ): Promise<Result<T>[]>;
}
export interface Bucket {
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | Uint8Array,
    options?: unknown,
  ): Promise<unknown>;
  get(
    key: string,
    options?: unknown,
  ): Promise<{
    body: ReadableStream;
    size: number;
    httpEtag: string;
    httpMetadata?: { contentType?: string };
    writeHttpMetadata(headers: Headers): void;
  } | null>;
  head(key: string): Promise<{ size: number; etag: string } | null>;
  delete(key: string): Promise<void>;
}
export interface Env {
  DB: Database;
  MEDIA: Bucket;
  ASSETS: { fetch(request: Request): Promise<Response> };
  APP_ENV: "production" | "development" | "test";
  STOREFRONT_ORIGIN: string;
  AUTH_ORIGIN: string;
  ADMIN_ORIGIN: string;
  SESSION_SECRET: string;
  PREVIEW_MODE?: string;
  INPOST_CLIENT_ID?: string;
  INPOST_CLIENT_SECRET?: string;
  INPOST_ORGANIZATION_ID?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_SECRET?: string;
  PAYPAL_WEBHOOK_ID?: string;
  PAYPAL_MERCHANT_ID?: string;
  PAYPAL_ENV?: "sandbox" | "live";
  MICROSOFT_CLIENT_ID?: string;
  MICROSOFT_CLIENT_SECRET?: string;
  MICROSOFT_TENANT_ID?: string;
  OAUTH_ENCRYPTION_KEY?: string;
  EMAIL_API_KEY?: string;
  EMAIL_FROM?: string;
  INITIAL_ADMIN_EMAIL?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}
export interface Context {
  request: Request;
  url: URL;
  env: Env;
  host: "store" | "auth" | "admin";
  requestId: string;
}
export interface Principal {
  id: string;
  email: string;
  name: string;
  role?: string;
  sessionId: string;
  email_verified_at?: string;
}
export type Row = Record<string, any>;
