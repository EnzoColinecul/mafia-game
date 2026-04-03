export const ROOM_TTL_SECONDS = Number(process.env.ROOM_TTL_SECONDS ?? 60 * 60 * 12);
export const USE_SSE = process.env.NEXT_PUBLIC_USE_ROOM_SSE !== '0';

export const KV_REST_URL = process.env.KV_REST_API_URL ?? process.env.VERCEL_KV_REST_API_URL ?? '';
export const KV_REST_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.VERCEL_KV_REST_API_TOKEN ?? '';

export const hasKvConfig = Boolean(KV_REST_URL && KV_REST_TOKEN);
