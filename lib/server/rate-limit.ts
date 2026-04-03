import { kvIncr } from './kv';

const WINDOW_SECONDS = 60;

export async function checkRateLimit(input: {
  ip: string;
  route: string;
  roomCode?: string;
  limit: number;
}): Promise<boolean> {
  const roomPart = input.roomCode ? `:${input.roomCode}` : '';
  const key = `rl:${input.route}${roomPart}:${input.ip}`;
  const count = await kvIncr(key, WINDOW_SECONDS);
  return count <= input.limit;
}
