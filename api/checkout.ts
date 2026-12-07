import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const mod = await import('./polar/checkout.js');
    return await mod.default(req, res);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Checkout module failed to load';
    console.error('[Checkout Wrapper] Error:', {
      message: msg,
      stack: err instanceof Error ? err.stack?.slice(0, 600) : undefined,
    });
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: `Checkout module error: ${msg}` }));
  }
}
