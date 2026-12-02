import { COLLECTIONS, contentKeys, paperFormat, videoGroup } from './feed-schema.js';

export const isConcept = item => item.format === 'Topic' || item.format === 'Primer';
export const formatLabel = item => isConcept(item) ? 'Concept' : item.mediaGroup === 'podcast' ? 'Podcast' : item.mediaGroup === 'course' ? 'Course' : item.format;
export const openLabel = item => item.format === 'Video' ? 'Watch' : item.format === 'Audio' ? 'Listen' : item.format === 'Playlist' ? 'Open playlist' : item.format === 'Repository' ? 'View repository' : isConcept(item) ? 'Explore concept' : /Paper|Preprint/.test(item.format) ? 'Read paper' : 'Read';
export const cardSummary = item => item.description || (item.why || '').match(/^.*?[.!?](?:\s+(?=[A-Z“])|$)/)?.[0].trim() || item.why;

export function publicDescription(value) {
  // Older editorial prompts sometimes mentioned private feedback in prose.
  // Drop those sentences as well as excluding structured preference fields.
  return String(value || '').split(/(?<=[.!?])\s+(?=[A-Z“])/).filter(sentence =>
    !/\b(you|your|reader|valued|liked|queued|saved|dismissed|antonio)\b|\bfeedback\b(?!\s+(?:loops?|control)\b)/i.test(
      sentence.replace(/\b(?:human|synthetic|neural|negative|positive|sensory|visual|user) feedback\b/gi,''))).join(' ');
}

export function libraryItems(items, state, view = 'valuable') {
  const field = {valuable:'valuable', saved:'queued', read:'read'}[view] || 'valuable';
  return items.filter(item => state[item.id]?.[field]).sort((a,b) => (state[b.id]?.updatedAt || '').localeCompare(state[a.id]?.updatedAt || ''));
}

// Public publication is an explicit field allowlist. Raw feedback, model traces,
// collection failures and the old knowledge archive never enter this export.
export function publicItem(item) {
  const fields = ['id','url','title','lane','format','section','minutes','readingTimeBasis','source','by','published','why','description','takeaway','image','evidenceBasis','edition','symbol','durationSeconds','audioSuitable','videoCount','mediaGroup','editorialKind'];
  const result = Object.fromEntries(fields.filter(key => item[key] !== undefined).map(key => [key,item[key]]));
  result.why = publicDescription(item.why) || item.title;
  if (result.description) {
    const description = publicDescription(result.description);
    if (description) result.description = description;
    else delete result.description;
  }
  if (result.takeaway) result.takeaway = publicDescription(result.takeaway);
  result.links = (item.links || []).map(({url,label}) => ({url,label}));
  return result;
}

export function publicEdition(edition) {
  const keys = edition.schema === 3 ? COLLECTIONS : ['home','news','video','audio','playlists'];
  return {schema:edition.schema,date:edition.date,publishedAt:edition.publishedAt,budgetMinutes:edition.budgetMinutes,
    ...(edition.schema >= 2 ? {nextAt:edition.nextAt,collections:Object.fromEntries(keys.map(key=>[key,edition.collections[key]]))} : {}),
    items:edition.items.map(publicItem),earlier:(edition.earlier || []).map(publicItem)};
}

export function collectionItems(edition, key) {
  const lookup = new Map(edition.items.map(item=>[item.id,item]));
  const list = name => (edition.collections?.[name] || []).map(id=>lookup.get(id)).filter(Boolean);
  if (edition.schema === 3) return list(key);
  // Older editions keep their original data. If they become the current feed
  // during a staged release, show only what qualifies for the new sections.
  const article = item => ['Article','Essay','Review'].includes(item.format) && !paperFormat(item);
  if (key === 'papers') return edition.items.filter(paperFormat);
  if (key === 'topics') return edition.items.filter(isConcept);
  if (key === 'video') return edition.items.filter(videoGroup);
  const news = list('news').filter(item=>article(item) && item.published);
  const newsKeys = new Set(news.flatMap(contentKeys));
  if (key === 'news') return news;
  return (edition.schema === 2 ? list('home') : edition.items).filter(item=>article(item) && !contentKeys(item).some(k=>newsKeys.has(k)));
}
