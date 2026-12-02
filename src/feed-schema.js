export const LANES = { ai: 'AI', bio: 'Bio', x: 'AI × Bio' };
export const SECTIONS = [
  { id: 'fresh', label: 'Fresh this week', note: 'New work worth your attention' },
  { id: 'canon', label: 'Worth returning to', note: 'Ideas beyond the news cycle' },
  { id: 'long', label: 'Go deeper', note: 'Make a little more time' },
  { id: 'primer', label: 'A concept to explore', note: 'Build your understanding' },
];
export const REASONS = ['Too basic', 'Too advanced', 'Already know it', 'Not my topic', 'Hype', 'Weak source'];
export const COLLECTIONS = ['home','news','papers','topics','video'];
export const VIDEO_GROUPS = {video:'Videos',course:'Courses & playlists',podcast:'Podcasts'};
const COLLECTION_LIMITS = {home:30,news:24,papers:30,topics:12,video:42};
export function safeURL(value) {
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
function youtubeRef(url) {
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./,'');
  if (!['youtube.com','m.youtube.com','youtu.be'].includes(host)) return null;
  if (url.pathname === '/playlist' && host !== 'youtu.be') {
    const list = url.searchParams.get('list');
    return /^(PL|UU|OLAK5)[\w-]{10,100}$/.test(list || '') ? ['course',list] : null;
  }
  const video = host === 'youtu.be' ? url.pathname.replace(/^\/|\/$/g,'') : url.pathname === '/watch' ? url.searchParams.get('v') : null;
  return /^[\w-]{11}$/.test(video || '') ? ['video',video] : null;
}
export function paperFormat(item) {
  const url = new URL(item.url), host = url.hostname.replace(/^www\./,''), path = url.pathname;
  if (['arxiv.org','biorxiv.org','medrxiv.org','openreview.net'].includes(host) || item.format === 'Preprint') return 'Preprint';
  if (host === 'nature.com' && item.format === 'Article' && item.editorialKind === 'commentary') return null;
  if (item.format === 'Paper' || ['doi.org','pubmed.ncbi.nlm.nih.gov','pmc.ncbi.nlm.nih.gov'].includes(host) ||
      (host === 'nature.com' && /^\/articles\/s\d/.test(path)) ||
      (host === 'science.org' && path.startsWith('/doi/')) ||
      (host === 'elifesciences.org' && path.startsWith('/articles/')) ||
      (host === 'journals.plos.org' && path.endsWith('/article')) ||
      (['cell.com','academic.oup.com','pnas.org','sciencedirect.com','jneurosci.org'].includes(host) && /\/(doi|article|fulltext|abstract|content|article-abstract)\//.test(path))) return 'Paper';
  return null;
}
export function videoGroup(item) {
  const ref = youtubeRef(new URL(item.url));
  if (!ref) return null;
  if (item.format === 'Playlist' && ref[0] === 'course') return 'course';
  if (item.format !== 'Video' || ref[0] !== 'video' || /#shorts\b|\b(trailer|teaser|highlights|clips?)\b/i.test(item.title)) return null;
  const group = item.mediaGroup === 'podcast' || (!item.mediaGroup && item.audioSuitable) ? 'podcast' : 'video';
  return Number.isInteger(item.durationSeconds) && item.durationSeconds >= (group === 'podcast' ? 1200 : 480) ? group : null;
}
export function contentKey(item) {
  const url = new URL(item.url);
  const host = url.hostname.replace(/^www\./,'');
  const ref = youtubeRef(url);
  if (ref) return 'youtube:' + ref.join(':');
  for (const key of [...url.searchParams.keys()]) if (key.startsWith('utm_') || ['fbclid','gclid'].includes(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  let path = url.pathname.replace(/\/$/,'');
  if (host === 'arxiv.org') path = path.replace(/^\/(?:pdf|html)\//,'/abs/').replace(/\.pdf$/,'').replace(/v\d+$/,'');
  if (['biorxiv.org','medrxiv.org'].includes(host)) path = path.replace(/v\d+(?:\.full(?:\.pdf)?)?$/,'');
  return host + path + url.search;
}
export function contentKeys(item) {
  const title = item.title.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu,'');
  return [contentKey(item),...(title.length >= 24 ? [`title:${title}`] : [])];
}
export function validateEdition(e) {
  const fail = message => { throw new Error(`Feed edition: ${message}`); };
  if (![1,2,3].includes(e.schema) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !Number.isFinite(Date.parse(e.publishedAt))) fail('invalid identity');
  if (!Array.isArray(e.items) || e.items.length < 1 || e.items.length > (e.schema >= 2 ? 160 : 12)) fail('invalid item count');
  if (e.schema === 1 && (!Number.isInteger(e.budgetMinutes) || e.budgetMinutes < 1 || e.budgetMinutes > 180)) fail('invalid reading budget');
  const ids = new Set();
  for (const i of e.items) {
    if (!/^[a-z0-9-]{4,64}$/.test(i.id) || ids.has(i.id)) fail('invalid or duplicate item ID');
    ids.add(i.id);
    if (!safeURL(i.url) || typeof i.title !== 'string' || !i.title.trim() || typeof i.why !== 'string' || !i.why.trim() || typeof i.format !== 'string' || !Object.hasOwn(LANES, i.lane) || !SECTIONS.some(s => s.id === i.section)) fail(`invalid item ${i.id}`);
    if (!Number.isInteger(i.minutes) || i.minutes < 1 || i.minutes > 1440) fail(`invalid duration ${i.id}`);
    if (i.readingTimeBasis !== undefined && !['page','estimate'].includes(i.readingTimeBasis)) fail('invalid reading-time basis');
    if (i.editorialKind !== undefined && (i.editorialKind !== 'commentary' || i.format !== 'Article' || !['nature.com','www.nature.com'].includes(new URL(i.url).hostname))) fail('invalid editorial kind');
    if (i.image && !safeURL(i.image)) fail('invalid image URL');
    if (i.description !== undefined && (typeof i.description !== 'string' || !i.description.trim() || i.description.length > 280 || /[<>\n\r]/.test(i.description))) fail('invalid description');
    if (i.durationSeconds !== undefined && (!Number.isInteger(i.durationSeconds) || i.durationSeconds < 0)) fail('invalid media duration');
    if (i.audioSuitable !== undefined && typeof i.audioSuitable !== 'boolean') fail('invalid audio classification');
    if (i.videoCount !== undefined && (!Number.isInteger(i.videoCount) || i.videoCount < 1)) fail('invalid playlist count');
    for (const l of i.links || []) if (!safeURL(l.url)) fail('invalid evidence link');
  }
  if (e.schema === 1 && e.items.filter(i=>i.section !== 'long').reduce((n,i)=>n+i.minutes,0) > e.budgetMinutes) fail('reading budget exceeded');
  if (e.schema === 3) {
    if (!(Date.parse(e.nextAt) > Date.parse(e.publishedAt))) fail('invalid next refresh');
    const used = new Set(), seen = new Set(), lookup = new Map(e.items.map(item=>[item.id,item]));
    const reading = item => item.format === 'Article' && !paperFormat(item);
    for (const key of COLLECTIONS) {
      const list = e.collections?.[key];
      if (!Array.isArray(list) || !list.length || list.length > COLLECTION_LIMITS[key] || list.some(id=>!lookup.has(id))) fail(`invalid ${key} collection`);
      const groups = new Set();
      for (const id of list) {
        const item = lookup.get(id), identities = contentKeys(item);
        if (used.has(id) || identities.some(k=>seen.has(k))) fail(`duplicate pick in ${key}`);
        used.add(id); identities.forEach(k=>seen.add(k));
        if (key !== 'video' && item.mediaGroup !== undefined) fail('media group on reading item');
        if (key === 'home' && !reading(item)) fail('non-article in Home');
        if (key === 'news') {
          if (!reading(item)) fail('primary paper or non-article in News');
          const age = Date.parse(e.date) - Date.parse(item.published);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(item.published) || !(age >= 0 && age <= 14*86400000)) fail('undated or stale news');
        }
        if (key === 'papers' && (!paperFormat(item) || !['Paper','Preprint'].includes(item.format))) fail('non-paper in Papers');
        if (key === 'topics' && !['Topic','Primer'].includes(item.format)) fail('non-concept in Topics');
        if (key === 'video') {
          const group = videoGroup(item);
          if (!group || group !== item.mediaGroup) fail('unverified video or wrong Video group');
          groups.add(group);
        }
      }
      if (key === 'video' && groups.size !== 3) fail('missing Video group');
    }
    if (used.size !== ids.size) fail('unassigned item');
  }
  if (e.schema === 2) {
    if (!Number.isFinite(Date.parse(e.nextAt))) fail('invalid next refresh');
    for (const key of ['home','news','video','audio','playlists']) {
      const list = e.collections?.[key];
      if (!Array.isArray(list) || list.length > 60 || new Set(list).size !== list.length || list.some(id=>!ids.has(id))) fail(`invalid ${key} collection`);
      const selected = list.map(id=>e.items.find(item=>item.id === id));
      if (key === 'video' && selected.some(item=>item.format !== 'Video')) fail('non-video in Video');
      if (key === 'audio' && selected.some(item=>item.format !== 'Audio' && !(item.format === 'Video' && item.audioSuitable))) fail('non-listenable item in Audio');
      if (key === 'playlists' && selected.some(item=>item.format !== 'Playlist')) fail('non-playlist in Playlists');
      if (key === 'news' && selected.some(item=>!Number.isFinite(Date.parse(item.published)) || Date.parse(e.date)-Date.parse(item.published) < 0 || Date.parse(e.date)-Date.parse(item.published) > 14*86400000)) fail('undated or stale news');
    }
    for (const [first,second] of [['home','news'],['video','audio']]) {
      const lookup = new Map(e.items.map(item=>[item.id,item]));
      const used = new Set(e.collections[first].flatMap(id=>contentKeys(lookup.get(id))));
      if (e.collections[second].some(id=>contentKeys(lookup.get(id)).some(key=>used.has(key)))) fail(`overlap between ${first} and ${second}`);
    }
  }
  if (e.earlier !== undefined && !Array.isArray(e.earlier)) fail('invalid earlier picks');
  for (const item of e.earlier || []) {
    if (ids.has(item.id)) fail('duplicate earlier pick');
    if (!SECTIONS.some(s=>s.id === item.section)) fail('invalid earlier section');
    validateEdition({...e,schema:1,budgetMinutes:180,items:[{...item,section:'long'}],earlier:[]});
    ids.add(item.id);
  }
  for (const c of e.cut || []) if (!safeURL(c.url) || !c.reason) fail('invalid cut record');
  return e;
}
export const readingTime = minutes => minutes >= 90 ? `≈ ${Math.round(minutes / 60)} h` : `≈ ${minutes} min`;
export const totalTime = minutes => minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} m` : ''}` : `${minutes} min`;
export function filterItems(items, { lane = 'all', format = 'all', q = '' } = {}) {
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return items.filter(i => (lane === 'all' || i.lane === lane) && (format === 'all' || i.format === format) && terms.every(t => `${i.title} ${i.source} ${i.by || ''} ${i.why}`.toLowerCase().includes(t)));
}
