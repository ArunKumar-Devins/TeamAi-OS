// GET  /api/storage         -> { value: "<json string or null>" }
// POST /api/storage { value } -> { result: "OK" }
//
// Backed by Upstash Redis's REST API. Everything the app has ever created
// lives under a single key, "content-items", as one JSON string — same
// shape as the old window.storage key, just persisted for real.
//
// This app has no login system, so this storage is effectively single-user:
// anyone with your deployed URL who calls this endpoint reads/writes the
// same data. That's fine for a personal tool. If you ever add multiple
// users, key each person's data by their user id instead of a fixed string.

const KEY = 'content-items';

export default async function handler(req, res) {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!baseUrl || !token) {
    res.status(500).json({ error: 'Upstash env vars are not set on the server' });
    return;
  }

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${baseUrl}/get/${KEY}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await r.json();
      res.status(200).json({ value: data.result || null });
      return;
    }

    if (req.method === 'POST') {
      const { value } = req.body || {};
      if (typeof value !== 'string') {
        res.status(400).json({ error: '"value" must be a JSON string' });
        return;
      }
      const r = await fetch(`${baseUrl}/set/${KEY}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'text/plain',
        },
        body: value,
      });
      const data = await r.json();
      res.status(200).json({ result: data.result });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
}
