import { getStoredRoom } from '@/lib/server/room-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const encoder = new TextEncoder();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return new Response('Missing room code', { status: 400 });
  }

  let isClosed = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let lastVersion = -1;

      const heartbeat = setInterval(() => {
        if (isClosed) return;
        controller.enqueue(encoder.encode(': ping\n\n'));
      }, 15000);

      const pushUpdates = async () => {
        if (isClosed) return;

        const room = await getStoredRoom(code);
        if (!room) {
          controller.enqueue(encoder.encode(`event: close\ndata: ${JSON.stringify({ reason: 'room_not_found' })}\n\n`));
          clearInterval(heartbeat);
          clearInterval(pollInterval);
          controller.close();
          isClosed = true;
          return;
        }

        if (room.version > lastVersion) {
          lastVersion = room.version;
          controller.enqueue(encoder.encode(`event: room\ndata: ${JSON.stringify({ room })}\n\n`));
        }
      };

      const pollInterval = setInterval(pushUpdates, 1000);
      void pushUpdates();

      request.signal.addEventListener('abort', () => {
        if (isClosed) return;
        clearInterval(heartbeat);
        clearInterval(pollInterval);
        isClosed = true;
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
