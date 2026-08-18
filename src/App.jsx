import React, { useState, useEffect } from 'react';
import {
  Search, PenTool, FileText, Image as ImageIcon, BarChart3, Calendar as CalendarIcon,
  Send, Sparkles, Plus, Trash2, ChevronRight, Loader2, Check, Copy,
  TrendingUp, Users, Eye, Share2, ArrowRight, Settings2, LayoutDashboard,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

/* ---------------------------------- constants ---------------------------------- */

const STAGES = [
  { key: 'idea', label: 'Research', icon: Search },
  { key: 'hook', label: 'Hook', icon: PenTool },
  { key: 'script', label: 'Script', icon: FileText },
  { key: 'design', label: 'Design', icon: ImageIcon },
  { key: 'scheduled', label: 'Schedule', icon: CalendarIcon },
  { key: 'published', label: 'Published', icon: Send },
];

const PLATFORMS = [
  { key: 'instagram', label: 'Instagram', badge: 'IG', bg: '#E1306C' },
  { key: 'tiktok', label: 'TikTok', badge: 'TT', bg: '#111111' },
  { key: 'youtube', label: 'YouTube', badge: 'YT', bg: '#FF0000' },
  { key: 'x', label: 'X', badge: 'X', bg: '#111111' },
  { key: 'linkedin', label: 'LinkedIn', badge: 'LI', bg: '#0A66C2' },
];

const CONTENT_TYPES = ['Reel', 'Carousel', 'YouTube'];

const DEPARTMENTS = [
  { role: 'Researcher', desc: 'Finds trends and viral opportunities.', icon: Search, tab: 'studio' },
  { role: 'Hook Writer', desc: 'Writes scroll-stopping openings.', icon: PenTool, tab: 'studio' },
  { role: 'Script Writer', desc: 'Turns ideas into full scripts.', icon: FileText, tab: 'studio' },
  { role: 'Designer', desc: 'Builds the visual brief.', icon: ImageIcon, tab: 'studio' },
  { role: 'Analyst', desc: 'Tracks what actually worked.', icon: BarChart3, tab: 'analytics' },
  { role: 'Manager', desc: 'Runs the whole pipeline.', icon: Settings2, tab: 'dashboard' },
  { role: 'Publisher', desc: 'Schedules and posts on time.', icon: Send, tab: 'calendar' },
];

const FONT_URL = "https://fonts.googleapis.com/css2?family=Archivo+Black&family=JetBrains+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap";

/* ---------------------------------- helpers ---------------------------------- */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function emptyItem() {
  return {
    id: uid(),
    title: 'Untitled idea',
    topic: '',
    platform: [],
    contentType: 'Reel',
    stageIndex: 0,
    research: { ideas: [], selectedIdea: null },
    hooks: [],
    selectedHook: '',
    script: null,
    captions: null,
    design: null,
    scheduledDate: '',
    scheduledTime: '',
    published: false,
    publishedAt: '',
    metrics: { views: '', retention: '', shares: '', comments: '', followerGrowth: '' },
    createdAt: new Date().toISOString(),
  };
}

async function callClaude(system, user) {
  // Calls our own /api/generate serverless function, which holds the real
  // Anthropic API key server-side and forwards the request. The browser
  // never sees the key.
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, user }),
  });
  if (!response.ok) throw new Error('request failed: ' + response.status);
  const data = await response.json();
  return data.text || '';
}

function parseJSON(text) {
  if (!text) return null;
  const clean = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(clean);
  } catch (e) {
    const match = clean.match(/\{[\s\S]*\}/) || clean.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (e2) {
        return null;
      }
    }
    return null;
  }
}

async function loadItems() {
  // Reads the saved content-items JSON blob from our /api/storage
  // function, which is backed by Upstash Redis.
  try {
    const res = await fetch('/api/storage');
    if (!res.ok) return [];
    const data = await res.json();
    if (data && data.value) return JSON.parse(data.value);
  } catch (e) {
    /* no data yet */
  }
  return [];
}

async function persistItems(items) {
  try {
    await fetch('/api/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: JSON.stringify(items) }),
    });
  } catch (e) {
    console.error('save failed', e);
  }
}

function startOfWeek(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function fmtDate(d) {
  return d.toISOString().slice(0, 10);
}

function formatClock(d) {
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${mo}.${da} \u00b7 ${hh}:${mm}`;
}

/* ---------------------------------- small atoms ---------------------------------- */

function Logo({ size = 26 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      {[...Array(8)].map((_, i) => (
        <rect key={i} x="11" y="1.5" width="2" height="8" rx="1" fill="#FF5A1F"
          transform={`rotate(${i * 45} 12 12)`} />
      ))}
    </svg>
  );
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-lg border p-4" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="fnt-mono t-10 uppercase tracking-wide" style={{ color: '#9A9384' }}>{label}</span>
        {Icon && <Icon size={14} color="#FF5A1F" />}
      </div>
      <div className="fnt-display text-2xl" style={{ color: '#16140F' }}>{value}</div>
    </div>
  );
}

function PanelShell({ title, roleTag, children }) {
  return (
    <div className="rounded-lg border p-4 md:p-5" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
      <div className="flex items-center gap-2 mb-4">
        <span className="fnt-mono t-10 uppercase tracking-widest px-2 py-0.5 rounded" style={{ background: '#FFF1EA', color: '#FF5A1F' }}>{roleTag}</span>
        <h3 className="fnt-display text-base" style={{ color: '#16140F' }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function AsyncButton({ onClick, loading, children, disabled }) {
  return (
    <button onClick={onClick} disabled={loading || disabled}
      className="flex items-center gap-2 fnt-mono text-xs uppercase px-4 py-2.5 rounded disabled:opacity-50 flex-shrink-0"
      style={{ background: '#FF5A1F', color: '#fff' }}>
      {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
      {loading ? 'Working\u2026' : children}
    </button>
  );
}

/* ---------------------------------- header ---------------------------------- */

function Header({ tab, setTab }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'studio', label: 'Studio', icon: Sparkles },
    { key: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <header className="border-b sticky top-0 z-10" style={{ borderColor: '#E4DFD2', background: '#F6F4EF' }}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Logo />
          <div>
            <div className="fnt-mono t-11 uppercase tracking-wide" style={{ color: '#16140F' }}>AI Content Team OS</div>
            <div className="fnt-mono t-9 uppercase" style={{ color: '#9A9384' }}>one creator &middot; seven agents</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="fnt-mono t-10" style={{ color: '#9A9384' }}>{formatClock(time)}</span>
          <div className="flex items-center gap-1.5 fnt-mono t-10 uppercase" style={{ color: '#5C7A52' }}>
            <span className="w-2 h-2 rounded-full pulse-dot inline-block" style={{ background: '#5C7A52' }} />
            all systems running
          </div>
        </div>
      </div>
      <nav className="max-w-6xl mx-auto px-4 md:px-8 flex gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className="flex items-center gap-1.5 px-4 py-2.5 fnt-mono t-11 uppercase tracking-wide border-b-2 whitespace-nowrap"
              style={{ borderColor: active ? '#FF5A1F' : 'transparent', color: active ? '#16140F' : '#9A9384' }}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

/* ---------------------------------- dashboard ---------------------------------- */

function Dashboard({ items, setTab, setSelectedId, addItem }) {
  const inStudio = items.filter((it) => !it.scheduledDate && !it.published).length;
  const scheduled = items.filter((it) => it.scheduledDate && !it.published).length;
  const published = items.filter((it) => it.published).length;
  const viewsArr = items.filter((it) => it.metrics && it.metrics.views).map((it) => Number(it.metrics.views) || 0);
  const avgViews = viewsArr.length ? Math.round(viewsArr.reduce((a, b) => a + b, 0) / viewsArr.length) : 0;

  return (
    <div>
      <div className="pt-8 pb-6">
        <div className="fnt-mono t-11 uppercase tracking-widest mb-2" style={{ color: '#FF5A1F' }}>Company OS v1.0</div>
        <h1 className="fnt-display text-3xl md:text-4xl leading-tight" style={{ color: '#16140F' }}>
          7 AI EMPLOYEES.<br /><span style={{ color: '#FF5A1F' }}>ONE CREATOR: YOU.</span>
        </h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        <StatCard label="Total pieces" value={items.length} icon={LayoutDashboard} />
        <StatCard label="In studio" value={inStudio} icon={Sparkles} />
        <StatCard label="Scheduled" value={scheduled} icon={CalendarIcon} />
        <StatCard label="Published" value={published} icon={Send} />
        <StatCard label="Avg views" value={avgViews.toLocaleString()} icon={Eye} />
      </div>

      {items.length === 0 && (
        <div className="rounded-lg border p-6 mb-8 text-center" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
          <div className="fnt-mono t-11 uppercase tracking-wide mb-2" style={{ color: '#9A9384' }}>No content yet</div>
          <p className="text-sm mb-4" style={{ color: '#5C574C' }}>Start with the Researcher &mdash; give it a topic and it'll hand you five ideas to run with.</p>
          <button onClick={addItem} className="fnt-mono text-xs uppercase px-4 py-2.5 rounded inline-flex items-center gap-1.5" style={{ background: '#FF5A1F', color: '#fff' }}>
            <Plus size={13} /> New content
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="fnt-mono t-11 uppercase tracking-widest" style={{ color: '#16140F' }}>Pipeline</h2>
            <button onClick={addItem} className="flex items-center gap-1.5 fnt-mono text-xs uppercase px-3 py-1.5 rounded" style={{ background: '#FF5A1F', color: '#fff' }}>
              <Plus size={13} /> New content
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {STAGES.map((stage, idx) => {
              const stageItems = items.filter((it) => {
                if (stage.key === 'published') return it.published === true;
                if (it.published) return false;
                if (stage.key === 'scheduled') return !!it.scheduledDate;
                if (it.scheduledDate) return false;
                if (stage.key === 'design') return it.stageIndex >= 3;
                return it.stageIndex === idx;
              });
              const Icon = stage.icon;
              return (
                <div key={stage.key} className="rounded-lg border p-3" style={{ borderColor: '#E4DFD2', background: '#FFFFFF', minHeight: 150 }}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Icon size={13} color="#FF5A1F" />
                    <span className="fnt-mono t-10 uppercase tracking-wide" style={{ color: '#9A9384' }}>{stage.label}</span>
                  </div>
                  <div className="space-y-1.5">
                    {stageItems.slice(0, 4).map((it) => (
                      <button key={it.id} onClick={() => { setSelectedId(it.id); setTab('studio'); }}
                        className="w-full text-left text-xs px-2 py-1.5 rounded truncate block" style={{ background: '#F6F4EF', color: '#16140F' }}>
                        {it.title}
                      </button>
                    ))}
                    {stageItems.length === 0 && <div className="text-xs" style={{ color: '#C4BFB0' }}>&mdash;</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="fnt-mono t-11 uppercase tracking-widest mb-3" style={{ color: '#16140F' }}>The team</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {DEPARTMENTS.map((dep) => {
            const Icon = dep.icon;
            return (
              <button key={dep.role} onClick={() => setTab(dep.tab)}
                className="flex items-center gap-3 rounded-lg border p-3 text-left"
                style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: '#FFF1EA' }}>
                  <Icon size={16} color="#FF5A1F" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm" style={{ color: '#16140F' }}>{dep.role}</div>
                  <div className="text-xs truncate" style={{ color: '#9A9384' }}>{dep.desc}</div>
                </div>
                <ChevronRight size={14} className="ml-auto flex-shrink-0" color="#C4BFB0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- studio: item header + pipeline rail ---------------------------------- */

function ItemHeader({ item, updateItem, deleteItem }) {
  return (
    <div className="rounded-lg border p-4 mb-4" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
      <div className="flex items-start justify-between gap-3">
        <input value={item.title} onChange={(e) => updateItem(item.id, { title: e.target.value })}
          className="fnt-display text-lg bg-transparent outline-none flex-1 min-w-0" style={{ color: '#16140F' }} />
        <button onClick={() => { if (window.confirm('Delete this content piece?')) deleteItem(item.id); }} className="p-1.5 rounded flex-shrink-0">
          <Trash2 size={15} color="#C4BFB0" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <select value={item.contentType} onChange={(e) => updateItem(item.id, { contentType: e.target.value })}
          className="fnt-mono t-11 uppercase border rounded px-2 py-1" style={{ borderColor: '#E4DFD2', color: '#16140F' }}>
          {CONTENT_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
        </select>
        {PLATFORMS.map((p) => {
          const active = item.platform.includes(p.key);
          return (
            <button key={p.key} onClick={() => {
              const next = active ? item.platform.filter((k) => k !== p.key) : [...item.platform, p.key];
              updateItem(item.id, { platform: next });
            }}
              className="fnt-mono t-10 uppercase px-2 py-1 rounded border"
              style={{ borderColor: active ? p.bg : '#E4DFD2', background: active ? p.bg : '#FFFFFF', color: active ? '#fff' : '#9A9384' }}>
              {p.badge}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StagePipeline({ stage, setStage, item }) {
  const keys = ['idea', 'hook', 'script', 'design', 'schedule'];
  const labels = ['Research', 'Hook', 'Script', 'Design', 'Schedule'];
  return (
    <div className="flex items-center mb-3 overflow-x-auto pb-1">
      {keys.map((k, i) => {
        const isActive = stage === k;
        const isDone = k === 'schedule' ? !!item.scheduledDate : item.stageIndex > i;
        return (
          <React.Fragment key={k}>
            <button onClick={() => setStage(k)} className="flex items-center gap-1.5 flex-shrink-0">
              <span className="w-6 h-6 rounded-full flex items-center justify-center fnt-mono t-10"
                style={{ background: isActive ? '#FF5A1F' : isDone ? '#16140F' : '#E4DFD2', color: isActive || isDone ? '#fff' : '#9A9384' }}>
                {isDone && !isActive ? <Check size={11} /> : i + 1}
              </span>
              <span className="fnt-mono t-10 uppercase whitespace-nowrap" style={{ color: isActive ? '#16140F' : '#9A9384' }}>{labels[i]}</span>
            </button>
            {i < keys.length - 1 && <span className="h-px w-6 md:w-10 flex-shrink-0" style={{ background: isDone ? '#16140F' : '#E4DFD2' }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ---------------------------------- studio: stage panels ---------------------------------- */

function ResearchPanel({ item, updateItem, onDone }) {
  const [topic, setTopic] = useState(item.topic || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    if (!topic.trim()) { setError('Enter a topic or niche first.'); return; }
    setError(''); setLoading(true);
    try {
      const system = 'You are the Researcher at a one-person AI content studio. Given a niche or topic, produce 5 concrete, timely content ideas with strong viral potential for short-form social content. Respond ONLY with valid JSON, no markdown, no preamble, in this exact shape: {"ideas":[{"title":string,"angle":string,"whyItWorks":string}]}';
      const user = `Niche/topic: ${topic}\nTarget platforms: ${item.platform.length ? item.platform.join(', ') : 'general short-form social'}\nContent type: ${item.contentType}\n\nGenerate 5 ideas.`;
      const text = await callClaude(system, user);
      const parsed = parseJSON(text);
      if (!parsed || !parsed.ideas) throw new Error('bad response');
      updateItem(item.id, { topic, research: { ideas: parsed.ideas, selectedIdea: item.research?.selectedIdea || null } });
    } catch (e) {
      setError('Research failed \u2014 try again.');
    } finally {
      setLoading(false);
    }
  }

  function selectIdea(idea) {
    updateItem(item.id, {
      title: idea.title,
      research: { ...item.research, selectedIdea: idea },
      stageIndex: Math.max(item.stageIndex, 1),
    });
  }

  return (
    <PanelShell title="Find the idea" roleTag="Researcher">
      <div className="flex flex-col md:flex-row gap-2 mb-4">
        <input value={topic} onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. AI trading bots, home espresso, solo founder productivity..."
          className="flex-1 border rounded px-3 py-2 text-sm outline-none" style={{ borderColor: '#E4DFD2' }} />
        <AsyncButton onClick={run} loading={loading}>Run research</AsyncButton>
      </div>
      {error && <div className="text-xs mb-3" style={{ color: '#C0392B' }}>{error}</div>}
      {item.research?.ideas?.length > 0 && (
        <div className="space-y-2">
          {item.research.ideas.map((idea, i) => {
            const isSel = item.research.selectedIdea?.title === idea.title;
            return (
              <button key={i} onClick={() => selectIdea(idea)} className="w-full text-left rounded-lg border p-3"
                style={{ borderColor: isSel ? '#FF5A1F' : '#E4DFD2', background: isSel ? '#FFF1EA' : '#F9F8F4' }}>
                <div className="text-sm font-semibold" style={{ color: '#16140F' }}>{idea.title}</div>
                <div className="text-xs mt-1" style={{ color: '#5C574C' }}>{idea.angle}</div>
                <div className="t-11 mt-1.5 fnt-mono" style={{ color: '#9A9384' }}>Why it works: {idea.whyItWorks}</div>
              </button>
            );
          })}
        </div>
      )}
      {item.research?.selectedIdea && (
        <div className="mt-4 flex justify-end">
          <button onClick={onDone} className="flex items-center gap-1 fnt-mono text-xs uppercase" style={{ color: '#FF5A1F' }}>
            Next: write the hook <ArrowRight size={13} />
          </button>
        </div>
      )}
    </PanelShell>
  );
}

function HookPanel({ item, updateItem, onDone }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    setError(''); setLoading(true);
    try {
      const system = 'You are the Hook Writer at a one-person AI content studio. Given a content idea, write 5 distinct scroll-stopping hooks for the first 3 seconds \u2014 vary the angle across a question, a bold claim, a story opener, a stat/number, and a controversial take. Keep each under 20 words. Respond ONLY with valid JSON, no markdown: {"hooks":[string,string,string,string,string]}';
      const idea = item.research?.selectedIdea;
      const user = `Idea: ${item.title}\nAngle: ${idea?.angle || item.topic}\nContent type: ${item.contentType}\nPlatforms: ${item.platform.join(', ') || 'general'}`;
      const text = await callClaude(system, user);
      const parsed = parseJSON(text);
      if (!parsed || !parsed.hooks) throw new Error('bad');
      updateItem(item.id, { hooks: parsed.hooks });
    } catch (e) {
      setError('Hook generation failed \u2014 try again.');
    } finally {
      setLoading(false);
    }
  }

  function selectHook(h) {
    updateItem(item.id, { selectedHook: h, stageIndex: Math.max(item.stageIndex, 2) });
  }

  return (
    <PanelShell title="Write the hook" roleTag="Hook Writer">
      <div className="mb-4">
        <AsyncButton onClick={run} loading={loading}>{item.hooks.length ? 'Regenerate hooks' : 'Generate hooks'}</AsyncButton>
      </div>
      {error && <div className="text-xs mb-3" style={{ color: '#C0392B' }}>{error}</div>}
      {item.hooks.length > 0 && (
        <div className="space-y-2">
          {item.hooks.map((h, i) => {
            const isSel = item.selectedHook === h;
            return (
              <button key={i} onClick={() => selectHook(h)} className="w-full text-left rounded-lg border p-3 text-sm"
                style={{ borderColor: isSel ? '#FF5A1F' : '#E4DFD2', background: isSel ? '#FFF1EA' : '#F9F8F4', color: '#16140F' }}>
                {h}
              </button>
            );
          })}
        </div>
      )}
      {item.selectedHook && (
        <div className="mt-4 flex justify-end">
          <button onClick={onDone} className="flex items-center gap-1 fnt-mono text-xs uppercase" style={{ color: '#FF5A1F' }}>
            Next: write the script <ArrowRight size={13} />
          </button>
        </div>
      )}
    </PanelShell>
  );
}

function scriptSystemPrompt(contentType) {
  const base = 'You are the Script Writer at a one-person AI content studio. Write in a punchy, direct, spoken voice meant to be read aloud on camera. Respond ONLY with valid JSON, no markdown, no preamble, in this exact shape: {"sections":[{"label":string,"content":string}],"captions":{"short":string,"medium":string,"long":string,"hashtags":[string,string,string,string,string]}}';
  if (contentType === 'Carousel') {
    return base + ' Structure "sections" as exactly these 8 slides in order, using these exact labels: "1. Hook","2. Problem","3. Solution","4. Steps","5. Results","6. Proof","7. Call to Action","8. Final Slide". Each content field is one slide worth of text, under 25 words.';
  }
  if (contentType === 'YouTube') {
    return base + ' Structure "sections" as exactly these labels in order: "Intro","Main Points","Story / Example","Conclusion","CTA". Write fuller spoken-style paragraphs suited to a longer video, but stay concise.';
  }
  return base + ' Structure "sections" as exactly these labels in order, following the Hook \u2192 Value \u2192 Proof \u2192 CTA framework: "Hook","Value","Proof","CTA". Keep the whole script tight \u2014 a Reel meant to be under 60 seconds spoken aloud.';
}

function ScriptPanel({ item, updateItem, onDone }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  async function run() {
    setError(''); setLoading(true);
    try {
      const system = scriptSystemPrompt(item.contentType);
      const user = `Idea: ${item.title}\nAngle: ${item.research?.selectedIdea?.angle || item.topic}\nSelected hook: ${item.selectedHook}\nPlatforms: ${item.platform.join(', ') || 'general'}`;
      const text = await callClaude(system, user);
      const parsed = parseJSON(text);
      if (!parsed || !parsed.sections) throw new Error('bad');
      updateItem(item.id, { script: parsed.sections, captions: parsed.captions, stageIndex: Math.max(item.stageIndex, 3) });
    } catch (e) {
      setError('Script generation failed \u2014 try again.');
    } finally {
      setLoading(false);
    }
  }

  function copy(text, key) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(key);
        setTimeout(() => setCopied(''), 1500);
      }).catch(() => {});
    }
  }

  const fullScript = item.script ? item.script.map((s) => `${s.label}\n${s.content}`).join('\n\n') : '';

  return (
    <PanelShell title={`Write the ${item.contentType.toLowerCase()} script`} roleTag="Script Writer">
      <div className="mb-4 flex items-center gap-2 flex-wrap">
        <AsyncButton onClick={run} loading={loading}>{item.script ? 'Regenerate script' : 'Write script'}</AsyncButton>
        {item.script && (
          <button onClick={() => copy(fullScript, 'script')} className="flex items-center gap-1.5 fnt-mono text-xs uppercase px-3 py-2 rounded border" style={{ borderColor: '#E4DFD2', color: '#16140F' }}>
            {copied === 'script' ? <Check size={13} /> : <Copy size={13} />} {copied === 'script' ? 'Copied' : 'Copy script'}
          </button>
        )}
      </div>
      {error && <div className="text-xs mb-3" style={{ color: '#C0392B' }}>{error}</div>}
      {item.script && (
        <div className="space-y-3 mb-5">
          {item.script.map((s, i) => (
            <div key={i} className="border-l-2 pl-3" style={{ borderColor: '#FF5A1F' }}>
              <div className="fnt-mono t-10 uppercase tracking-wide mb-0.5" style={{ color: '#9A9384' }}>{s.label}</div>
              <div className="text-sm" style={{ color: '#16140F' }}>{s.content}</div>
            </div>
          ))}
        </div>
      )}
      {item.captions && (
        <div>
          <div className="fnt-mono t-10 uppercase tracking-widest mb-2" style={{ color: '#9A9384' }}>Captions</div>
          {['short', 'medium', 'long'].map((len) => (
            <div key={len} className="mb-2 flex items-start gap-2">
              <span className="fnt-mono t-9 uppercase mt-1 w-12 flex-shrink-0" style={{ color: '#9A9384' }}>{len}</span>
              <div className="text-xs flex-1" style={{ color: '#16140F' }}>{item.captions[len]}</div>
              <button onClick={() => copy(item.captions[len], len)} className="flex-shrink-0 p-1">
                {copied === len ? <Check size={12} color="#5C7A52" /> : <Copy size={12} color="#C4BFB0" />}
              </button>
            </div>
          ))}
          {item.captions.hashtags && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.captions.hashtags.map((h, i) => (
                <span key={i} className="fnt-mono t-10 px-1.5 py-0.5 rounded" style={{ background: '#F6F4EF', color: '#5C7A52' }}>#{String(h).replace(/^#/, '')}</span>
              ))}
            </div>
          )}
        </div>
      )}
      {item.script && (
        <div className="mt-4 flex justify-end">
          <button onClick={onDone} className="flex items-center gap-1 fnt-mono text-xs uppercase" style={{ color: '#FF5A1F' }}>
            Next: design brief <ArrowRight size={13} />
          </button>
        </div>
      )}
    </PanelShell>
  );
}

function DesignPanel({ item, updateItem, onDone }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    setError(''); setLoading(true);
    try {
      const system = 'You are the Designer at a one-person AI content studio. Given a script, write a concise, actionable visual design brief for whoever builds the actual graphics in Canva or Figma. Respond ONLY with valid JSON, no markdown: {"moodDirection":string,"colorPalette":["#RRGGBB","#RRGGBB","#RRGGBB","#RRGGBB"],"layoutNotes":[string,string,string,string],"thumbnailConcept":string}';
      const scriptSummary = item.script ? item.script.map((s) => `${s.label}: ${s.content}`).join(' | ') : item.title;
      const user = `Idea: ${item.title}\nContent type: ${item.contentType}\nScript: ${scriptSummary}`;
      const text = await callClaude(system, user);
      const parsed = parseJSON(text);
      if (!parsed) throw new Error('bad');
      updateItem(item.id, { design: parsed, stageIndex: Math.max(item.stageIndex, 4) });
    } catch (e) {
      setError('Design brief failed \u2014 try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PanelShell title="Build the design brief" roleTag="Designer">
      <div className="mb-4">
        <AsyncButton onClick={run} loading={loading}>{item.design ? 'Regenerate brief' : 'Generate design brief'}</AsyncButton>
      </div>
      {error && <div className="text-xs mb-3" style={{ color: '#C0392B' }}>{error}</div>}
      {item.design && (
        <div className="space-y-4">
          <div>
            <div className="fnt-mono t-10 uppercase tracking-wide mb-1" style={{ color: '#9A9384' }}>Mood direction</div>
            <div className="text-sm" style={{ color: '#16140F' }}>{item.design.moodDirection}</div>
          </div>
          <div>
            <div className="fnt-mono t-10 uppercase tracking-wide mb-1" style={{ color: '#9A9384' }}>Palette</div>
            <div className="flex gap-2 flex-wrap">
              {(item.design.colorPalette || []).map((c, i) => (
                <div key={i} className="flex items-center gap-1.5 border rounded px-2 py-1" style={{ borderColor: '#E4DFD2' }}>
                  <span className="w-3.5 h-3.5 rounded-full border inline-block" style={{ background: /^#/.test(c) ? c : '#E4DFD2', borderColor: '#E4DFD2' }} />
                  <span className="fnt-mono t-10" style={{ color: '#5C574C' }}>{c}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="fnt-mono t-10 uppercase tracking-wide mb-1" style={{ color: '#9A9384' }}>Layout notes</div>
            <ul className="space-y-1">
              {(item.design.layoutNotes || []).map((n, i) => (
                <li key={i} className="text-sm flex gap-2" style={{ color: '#16140F' }}><span style={{ color: '#FF5A1F' }}>&mdash;</span>{n}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="fnt-mono t-10 uppercase tracking-wide mb-1" style={{ color: '#9A9384' }}>Thumbnail concept</div>
            <div className="text-sm" style={{ color: '#16140F' }}>{item.design.thumbnailConcept}</div>
          </div>
        </div>
      )}
      {item.design && (
        <div className="mt-4 flex justify-end">
          <button onClick={onDone} className="flex items-center gap-1 fnt-mono text-xs uppercase" style={{ color: '#FF5A1F' }}>
            Next: schedule it <ArrowRight size={13} />
          </button>
        </div>
      )}
    </PanelShell>
  );
}

function SchedulePanel({ item, updateItem }) {
  return (
    <PanelShell title="Schedule &amp; publish" roleTag="Publisher">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div>
          <label className="fnt-mono t-10 uppercase tracking-wide block mb-1" style={{ color: '#9A9384' }}>Date</label>
          <input type="date" value={item.scheduledDate} onChange={(e) => updateItem(item.id, { scheduledDate: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm" style={{ borderColor: '#E4DFD2' }} />
        </div>
        <div>
          <label className="fnt-mono t-10 uppercase tracking-wide block mb-1" style={{ color: '#9A9384' }}>Time</label>
          <input type="time" value={item.scheduledTime} onChange={(e) => updateItem(item.id, { scheduledTime: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm" style={{ borderColor: '#E4DFD2' }} />
        </div>
      </div>
      {item.platform.length === 0 && (
        <div className="text-xs mb-3" style={{ color: '#C0392B' }}>Pick at least one platform up top before scheduling.</div>
      )}
      {item.scheduledDate && (
        <div className="text-xs fnt-mono mb-3" style={{ color: '#5C7A52' }}>
          On the calendar for {item.scheduledDate}{item.scheduledTime ? ` at ${item.scheduledTime}` : ''}.
        </div>
      )}
      {item.scheduledDate && !item.published && (
        <button onClick={() => updateItem(item.id, { published: true, publishedAt: new Date().toISOString() })}
          className="fnt-mono text-xs uppercase px-4 py-2.5 rounded" style={{ background: '#16140F', color: '#fff' }}>
          Mark as published
        </button>
      )}
      {item.published && (
        <div className="flex items-center gap-1.5 fnt-mono text-xs uppercase" style={{ color: '#5C7A52' }}>
          <Check size={14} /> Published
        </div>
      )}
    </PanelShell>
  );
}

/* ---------------------------------- studio: wrapper ---------------------------------- */

function Studio({ items, selected, selectedId, setSelectedId, addItem, updateItem, deleteItem }) {
  const [stage, setStage] = useState('idea');

  useEffect(() => {
    if (selected) {
      if (selected.scheduledDate || selected.stageIndex >= 4) {
        setStage('schedule');
      } else {
        const keys = ['idea', 'hook', 'script', 'design'];
        setStage(keys[selected.stageIndex] || 'idea');
      }
    }
  }, [selectedId]);

  return (
    <div className="pt-8 flex flex-col md:flex-row gap-6">
      <aside className="md:w-64 flex-shrink-0">
        <button onClick={addItem} className="w-full flex items-center justify-center gap-1.5 fnt-mono text-xs uppercase px-3 py-2.5 rounded mb-3" style={{ background: '#FF5A1F', color: '#fff' }}>
          <Plus size={13} /> New content
        </button>
        <div className="space-y-1.5 overflow-y-auto pr-1" style={{ maxHeight: '60vh' }}>
          {items.length === 0 && (
            <div className="text-xs fnt-mono p-3 rounded border" style={{ color: '#9A9384', borderColor: '#E4DFD2' }}>
              No content yet. Start here \u2014 the Researcher will help you find an idea.
            </div>
          )}
          {items.map((it) => (
            <button key={it.id} onClick={() => setSelectedId(it.id)}
              className="w-full text-left rounded-lg border p-2.5"
              style={{ borderColor: selectedId === it.id ? '#FF5A1F' : '#E4DFD2', background: selectedId === it.id ? '#FFF1EA' : '#FFFFFF' }}>
              <div className="text-sm font-semibold truncate" style={{ color: '#16140F' }}>{it.title}</div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="fnt-mono t-9 uppercase px-1.5 py-0.5 rounded" style={{ background: '#F6F4EF', color: '#9A9384' }}>
                  {it.published ? 'Published' : it.scheduledDate ? 'Scheduled' : (STAGES[it.stageIndex] ? STAGES[it.stageIndex].label : 'Research')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex-1 min-w-0">
        {!selected && (
          <div className="rounded-lg border p-12 text-center" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
            <Sparkles size={24} color="#FF5A1F" className="mx-auto mb-3" />
            <div className="fnt-mono text-xs uppercase" style={{ color: '#9A9384' }}>Select or create a piece of content to begin.</div>
          </div>
        )}
        {selected && (
          <>
            <ItemHeader item={selected} updateItem={updateItem} deleteItem={deleteItem} />
            <StagePipeline stage={stage} setStage={setStage} item={selected} />
            <div className="mt-2">
              {stage === 'idea' && <ResearchPanel item={selected} updateItem={updateItem} onDone={() => setStage('hook')} />}
              {stage === 'hook' && <HookPanel item={selected} updateItem={updateItem} onDone={() => setStage('script')} />}
              {stage === 'script' && <ScriptPanel item={selected} updateItem={updateItem} onDone={() => setStage('design')} />}
              {stage === 'design' && <DesignPanel item={selected} updateItem={updateItem} onDone={() => setStage('schedule')} />}
              {stage === 'schedule' && <SchedulePanel item={selected} updateItem={updateItem} />}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------- calendar ---------------------------------- */

function CalendarView({ items, setTab, setSelectedId }) {
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const dayNames = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  const scheduledItems = items
    .filter((it) => it.scheduledDate)
    .sort((a, b) => (a.scheduledDate + (a.scheduledTime || '')).localeCompare(b.scheduledDate + (b.scheduledTime || '')));

  return (
    <div className="pt-8 pb-8">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h1 className="fnt-display text-2xl" style={{ color: '#16140F' }}>Content calendar</h1>
        <div className="flex items-center gap-2 fnt-mono text-xs uppercase">
          <button onClick={() => setWeekStart((d) => { const nd = new Date(d); nd.setDate(nd.getDate() - 7); return nd; })}
            className="px-2 py-1 border rounded" style={{ borderColor: '#E4DFD2' }}>&larr; Prev</button>
          <button onClick={() => setWeekStart(startOfWeek(new Date()))} className="px-2 py-1 border rounded" style={{ borderColor: '#E4DFD2' }}>Today</button>
          <button onClick={() => setWeekStart((d) => { const nd = new Date(d); nd.setDate(nd.getDate() + 7); return nd; })}
            className="px-2 py-1 border rounded" style={{ borderColor: '#E4DFD2' }}>Next &rarr;</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-8">
        {days.map((d, i) => {
          const key = fmtDate(d);
          const dayItems = items.filter((it) => it.scheduledDate === key);
          const isToday = key === fmtDate(new Date());
          return (
            <div key={key} className="rounded-lg border p-2" style={{ borderColor: isToday ? '#FF5A1F' : '#E4DFD2', background: '#FFFFFF', minHeight: 140 }}>
              <div className="fnt-mono t-10 uppercase mb-1" style={{ color: isToday ? '#FF5A1F' : '#9A9384' }}>{dayNames[i]} {d.getDate()}</div>
              <div className="space-y-1">
                {dayItems.map((it) => (
                  <button key={it.id} onClick={() => { setSelectedId(it.id); setTab('studio'); }}
                    className="w-full text-left rounded px-1.5 py-1 block" style={{ background: it.published ? '#EAF3E8' : '#FFF1EA' }}>
                    <div className="flex gap-1 flex-wrap mb-0.5">
                      {it.platform.map((pk) => {
                        const p = PLATFORMS.find((pp) => pp.key === pk);
                        return p ? <span key={pk} className="fnt-mono t-8 px-1 rounded" style={{ background: p.bg, color: '#fff' }}>{p.badge}</span> : null;
                      })}
                    </div>
                    <div className="t-11" style={{ color: '#16140F' }}>{it.title}</div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border overflow-hidden" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
        <div className="px-4 py-3 border-b fnt-mono t-10 uppercase tracking-widest" style={{ borderColor: '#E4DFD2', color: '#9A9384' }}>Scheduled &amp; published</div>
        {scheduledItems.length === 0 && <div className="p-4 text-xs" style={{ color: '#9A9384' }}>Nothing scheduled yet &mdash; schedule a piece from the Studio.</div>}
        {scheduledItems.map((it) => (
          <div key={it.id} className="flex items-center justify-between px-4 py-2.5 border-b last:border-b-0" style={{ borderColor: '#F0EDE4' }}>
            <button onClick={() => { setSelectedId(it.id); setTab('studio'); }} className="text-sm text-left truncate" style={{ color: '#16140F' }}>{it.title}</button>
            <div className="flex items-center gap-3 flex-shrink-0">
              <span className="fnt-mono t-10" style={{ color: '#9A9384' }}>{it.scheduledDate} {it.scheduledTime}</span>
              <span className="fnt-mono t-10 uppercase px-2 py-0.5 rounded" style={{ background: it.published ? '#EAF3E8' : '#FFF1EA', color: it.published ? '#3D7A34' : '#FF5A1F' }}>
                {it.published ? 'Published' : 'Scheduled'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------- analytics ---------------------------------- */

function Analytics({ items, updateItem }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const published = items.filter((it) => it.published);
  const num = (v) => Number(v) || 0;
  const totals = published.reduce((acc, it) => {
    acc.views += num(it.metrics.views);
    acc.shares += num(it.metrics.shares);
    acc.comments += num(it.metrics.comments);
    acc.followerGrowth += num(it.metrics.followerGrowth);
    return acc;
  }, { views: 0, shares: 0, comments: 0, followerGrowth: 0 });
  const retentions = published.map((it) => num(it.metrics.retention)).filter((v) => v > 0);
  const avgRetention = retentions.length ? Math.round(retentions.reduce((a, b) => a + b, 0) / retentions.length) : 0;

  const chartData = published
    .filter((it) => num(it.metrics.views) > 0)
    .sort((a, b) => num(b.metrics.views) - num(a.metrics.views))
    .slice(0, 8)
    .map((it) => ({ name: it.title.length > 14 ? it.title.slice(0, 14) + '\u2026' : it.title, views: num(it.metrics.views) }));

  async function runInsights() {
    const withMetrics = published.filter((it) => num(it.metrics.views) > 0);
    if (withMetrics.length < 2) { setError('Log metrics on at least 2 published posts first.'); return; }
    setError(''); setLoading(true);
    try {
      const system = 'You are the Analyst at a one-person AI content studio. Given performance data across several posts, find real patterns in what worked and give specific, actionable recommendations for future content. Respond ONLY with valid JSON, no markdown: {"insights":[string,string,string],"recommendations":[string,string,string]}';
      const dataSummary = withMetrics.map((it) =>
        `"${it.title}" (${it.contentType}, ${it.platform.join('/')}, hook: "${it.selectedHook}"): ${it.metrics.views} views, ${it.metrics.retention}% retention, ${it.metrics.shares} shares, ${it.metrics.comments} comments`
      ).join('\n');
      const text = await callClaude(system, `Performance data:\n${dataSummary}`);
      const parsed = parseJSON(text);
      if (!parsed) throw new Error('bad');
      setInsights(parsed);
    } catch (e) {
      setError('Analysis failed \u2014 try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-8 pb-8">
      <h1 className="fnt-display text-2xl mb-6" style={{ color: '#16140F' }}>Analytics</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatCard label="Total views" value={totals.views.toLocaleString()} icon={Eye} />
        <StatCard label="Avg retention" value={avgRetention + '%'} icon={TrendingUp} />
        <StatCard label="Total shares" value={totals.shares.toLocaleString()} icon={Share2} />
        <StatCard label="Follower growth" value={'+' + totals.followerGrowth.toLocaleString()} icon={Users} />
      </div>

      {chartData.length > 0 && (
        <div className="rounded-lg border p-4 mb-8" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
          <div className="fnt-mono t-10 uppercase tracking-widest mb-3" style={{ color: '#9A9384' }}>Top performing content</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE4" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} stroke="#9A9384" />
              <YAxis tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} stroke="#9A9384" />
              <Tooltip />
              <Bar dataKey="views" fill="#FF5A1F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="rounded-lg border overflow-hidden mb-8" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
        <div className="px-4 py-3 border-b fnt-mono t-10 uppercase tracking-widest" style={{ borderColor: '#E4DFD2', color: '#9A9384' }}>Log performance</div>
        {published.length === 0 && <div className="p-4 text-xs" style={{ color: '#9A9384' }}>Nothing published yet.</div>}
        {published.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="fnt-mono t-9 uppercase" style={{ color: '#9A9384' }}>
                  <th className="text-left px-4 py-2">Title</th>
                  <th className="text-left px-2 py-2">Views</th>
                  <th className="text-left px-2 py-2">Retention %</th>
                  <th className="text-left px-2 py-2">Shares</th>
                  <th className="text-left px-2 py-2">Comments</th>
                  <th className="text-left px-2 py-2">Followers +</th>
                </tr>
              </thead>
              <tbody>
                {published.map((it) => (
                  <tr key={it.id} className="border-t" style={{ borderColor: '#F0EDE4' }}>
                    <td className="px-4 py-2 truncate" style={{ color: '#16140F', maxWidth: 160 }}>{it.title}</td>
                    {['views', 'retention', 'shares', 'comments', 'followerGrowth'].map((field) => (
                      <td key={field} className="px-2 py-1.5">
                        <input value={it.metrics[field]} onChange={(e) => updateItem(it.id, { metrics: { ...it.metrics, [field]: e.target.value } })}
                          className="w-20 border rounded px-1.5 py-1 text-xs" style={{ borderColor: '#E4DFD2' }} placeholder="0" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-lg border p-4" style={{ borderColor: '#E4DFD2', background: '#FFFFFF' }}>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="fnt-mono t-10 uppercase tracking-widest" style={{ color: '#9A9384' }}>Analyst insights</div>
          <AsyncButton onClick={runInsights} loading={loading}>Analyze patterns</AsyncButton>
        </div>
        {error && <div className="text-xs mb-2" style={{ color: '#C0392B' }}>{error}</div>}
        {insights && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="fnt-mono t-10 uppercase mb-1.5" style={{ color: '#FF5A1F' }}>What's working</div>
              <ul className="space-y-1.5">
                {insights.insights.map((s, i) => <li key={i} className="text-sm" style={{ color: '#16140F' }}>&mdash; {s}</li>)}
              </ul>
            </div>
            <div>
              <div className="fnt-mono t-10 uppercase mb-1.5" style={{ color: '#FF5A1F' }}>Do next</div>
              <ul className="space-y-1.5">
                {insights.recommendations.map((s, i) => <li key={i} className="text-sm" style={{ color: '#16140F' }}>&mdash; {s}</li>)}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- app ---------------------------------- */

export default function App() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    (async () => {
      const loadedItems = await loadItems();
      setItems(loadedItems);
      setLoaded(true);
      if (loadedItems.length) setSelectedId(loadedItems[0].id);
    })();
  }, []);

  useEffect(() => {
    if (loaded) persistItems(items);
  }, [items, loaded]);

  function updateItem(id, patch) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function addItem() {
    const it = emptyItem();
    setItems((prev) => [it, ...prev]);
    setSelectedId(it.id);
    setTab('studio');
  }

  function deleteItem(id) {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  const selected = items.find((it) => it.id === selectedId) || null;

  return (
    <div className="min-h-screen" style={{ background: '#F6F4EF', fontFamily: "'Inter', system-ui, sans-serif", color: '#16140F' }}>
      <style>{`
        @import url('${FONT_URL}');
        .fnt-display { font-family: 'Archivo Black', 'Arial Black', sans-serif; }
        .fnt-mono { font-family: 'JetBrains Mono', 'Courier New', monospace; }
        .t-8 { font-size: 8px; }
        .t-9 { font-size: 9px; }
        .t-10 { font-size: 10px; }
        .t-11 { font-size: 11px; }
        @keyframes pulseDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
        .pulse-dot { animation: pulseDot 2s ease-in-out infinite; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: #DDD8CC; border-radius: 4px; }
        input, select { font-family: 'Inter', system-ui, sans-serif; }
      `}</style>
      <Header tab={tab} setTab={setTab} />
      <main className="max-w-6xl mx-auto px-4 md:px-8 pb-24">
        {tab === 'dashboard' && (
          <Dashboard items={items} setTab={setTab} setSelectedId={setSelectedId} addItem={addItem} />
        )}
        {tab === 'studio' && (
          <Studio
            items={items} selected={selected} selectedId={selectedId}
            setSelectedId={setSelectedId} addItem={addItem} updateItem={updateItem} deleteItem={deleteItem}
          />
        )}
        {tab === 'calendar' && (
          <CalendarView items={items} setTab={setTab} setSelectedId={setSelectedId} />
        )}
        {tab === 'analytics' && (
          <Analytics items={items} updateItem={updateItem} />
        )}
      </main>
    </div>
  );
}
