// atividade do github para a home: contagem por dia dos ultimos 90 dias e o ultimo commit publico.
// sem token usa os eventos publicos. com GITHUB_TOKEN na vercel usa o calendario de contribuicoes,
// que tambem conta os repos privados se o perfil mostrar contribuicoes privadas.
'use strict';

const USER = 'sonderzudo-lab';
const DAYS = 90;
const DAY = 86400000;
const OFFSET = -3 * 3600000; // America/Sao_Paulo
const UA = 'kaueprata-site';

const dayKey = (ms) => new Date(ms + OFFSET).toISOString().slice(0, 10);

function emptyDays() {
  const today = Date.now();
  const keys = [];
  for (let i = DAYS - 1; i >= 0; i--) keys.push(dayKey(today - i * DAY));
  return keys;
}

async function get(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`github ${r.status}`);
  return r.json();
}

async function fromEvents() {
  const keys = emptyDays();
  const count = Object.fromEntries(keys.map((k) => [k, 0]));
  let last = null;
  for (let page = 1; page <= 3; page++) {
    const events = await get(`https://api.github.com/users/${USER}/events/public?per_page=100&page=${page}`, {
      headers: { 'user-agent': UA, accept: 'application/vnd.github+json' },
    });
    for (const e of events) {
      const k = dayKey(Date.parse(e.created_at));
      if (!(k in count)) continue;
      const n = e.type === 'PushEvent' ? (e.payload && e.payload.size) || 1 : 1;
      count[k] += n;
      if (!last && e.type === 'PushEvent') last = { repo: e.repo.name.split('/').pop(), at: e.created_at };
    }
    if (events.length < 100) break;
  }
  const days = keys.map((k) => count[k]);
  return { days, total: days.reduce((a, b) => a + b, 0), last };
}

async function fromCalendar(token) {
  const to = new Date();
  const from = new Date(to.getTime() - (DAYS - 1) * DAY);
  const query = `query($u:String!,$f:DateTime!,$t:DateTime!){user(login:$u){contributionsCollection(from:$f,to:$t){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
  const d = await get('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'user-agent': UA, authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { u: USER, f: from.toISOString(), t: to.toISOString() } }),
  });
  const weeks = d.data.user.contributionsCollection.contributionCalendar.weeks;
  const byDay = {};
  weeks.forEach((w) => w.contributionDays.forEach((x) => { byDay[x.date] = x.contributionCount; }));
  const days = emptyDays().map((k) => byDay[k] || 0);
  let last = null;
  try { last = (await fromEvents()).last; } catch (e) {}
  return { days, total: days.reduce((a, b) => a + b, 0), last };
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.setHeader('allow', 'GET');
    return res.status(405).json({ error: 'method' });
  }
  try {
    const token = process.env.GITHUB_TOKEN;
    const data = token ? await fromCalendar(token) : await fromEvents();
    res.setHeader('cache-control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(data);
  } catch (e) {
    res.setHeader('cache-control', 'public, s-maxage=300');
    return res.status(502).json({ error: 'github' });
  }
};

module.exports.fromEvents = fromEvents;
