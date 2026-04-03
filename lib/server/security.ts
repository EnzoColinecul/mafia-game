import { createHash, randomBytes } from 'crypto';

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function createHostToken(): string {
  return randomBytes(24).toString('hex');
}

export function hashHostToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function safeCompareHash(inputToken: string, expectedHash: string): boolean {
  return hashHostToken(inputToken) === expectedHash;
}
