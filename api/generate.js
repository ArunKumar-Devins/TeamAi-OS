// POST /api/generate  { system, user } -> { text }
//
// This is the only place your real Anthropic API key is used. It lives in
// the ANTHROPIC_API_KEY environment variable on Vercel, never in the
// browser bundle, so it can't be read or stolen by anyone visiting the site.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set on the server' });
    return;
  }

  try {
    const { system, user } = req.body || {};
    if (!user) {
      res.status(400).json({ error: 'Missing "user" prompt in request body' });
      return;
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        // Swap this for whichever model you want to run in production.
        model: 'claude-sonnet-5',
        max_tokens: 1000,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(response.status).json({ error: errText });
      return;
    }

    const data = await response.json();
    const text = (data.content || []).map((b) => b.text || '').join('\n');
    res.status(200).json({ text });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
}
