import { KV_REST_TOKEN, KV_REST_URL, hasKvConfig } from './env';

const inMemoryKv = new Map<string, { value: string; expiresAt: number | null }>();

function cleanupExpired() {
  const now = Date.now();
  for (const [key, entry] of inMemoryKv.entries()) {
    if (entry.expiresAt && entry.expiresAt <= now) {
      inMemoryKv.delete(key);
    }
  }
}

function encodeSegment(value: string): string {
  return encodeURIComponent(value);
}

async function redisCommand<T>(...parts: string[]): Promise<T> {
  const path = parts.map(encodeSegment).join('/');
  const response = await fetch(`${KV_REST_URL}/${path}`, {
    headers: {
      Authorization: `Bearer ${KV_REST_TOKEN}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`KV command failed: ${response.status}`);
  }

  const data = (await response.json()) as { result: T };
  return data.result;
}

export async function kvGet(key: string): Promise<string | null> {
  if (hasKvConfig) {
    const result = await redisCommand<string | null>('GET', key);
    return result;
  }

  cleanupExpired();
  return inMemoryKv.get(key)?.value ?? null;
}

export async function kvSet(key: string, value: string, ttlSeconds?: number): Promise<void> {
  if (hasKvConfig) {
    if (ttlSeconds) {
      await redisCommand('SET', key, value, 'EX', String(ttlSeconds));
      return;
    }

    await redisCommand('SET', key, value);
    return;
  }

  const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
  inMemoryKv.set(key, { value, expiresAt });
}

export async function kvIncr(key: string, ttlSeconds?: number): Promise<number> {
  if (hasKvConfig) {
    const result = await redisCommand<number>('INCR', key);
    if (ttlSeconds && result === 1) {
      await redisCommand('EXPIRE', key, String(ttlSeconds));
    }
    return result;
  }

  cleanupExpired();
  const existing = inMemoryKv.get(key);
  const current = existing ? Number(existing.value) || 0 : 0;
  const next = current + 1;
  const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : existing?.expiresAt ?? null;
  inMemoryKv.set(key, { value: String(next), expiresAt });
  return next;
}
