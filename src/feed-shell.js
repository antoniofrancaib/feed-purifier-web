import { isFeedRoute, renderFeed } from './feed.js';

const main = document.querySelector('#main');
const status = document.querySelector('#navigation-status');
let revision = 0;
async function render(focus = false) {
  const own = ++revision;
  const title = await renderFeed(main,()=>own === revision);
  if (own !== revision) return;
  status.textContent = title || '';
  if (focus) { main.querySelector('h1')?.focus({preventScroll:true}); window.scrollTo(0,0); }
}
document.addEventListener('click',event=>{
  const a = event.target.closest('a[data-library-link]');
  if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || !isFeedRoute(url.pathname)) return;
  event.preventDefault();
  history.pushState(null,'',url.pathname+url.search+url.hash);
  render(true);
});
window.addEventListener('popstate',()=>isFeedRoute(location.pathname) ? render(true) : location.reload());
const themeSwitch = document.querySelector('#theme-switch');
const themeButtons = [...(themeSwitch?.querySelectorAll('[data-theme-value]') || [])];
const system = matchMedia('(prefers-color-scheme: dark)');
let selected;
try { selected = localStorage.getItem('knowledge-theme'); } catch {}
function setTheme(value) {
  const mode = value === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  for (const btn of themeButtons) btn.setAttribute('aria-pressed', String(btn.dataset.themeValue === mode));
}
setTheme(selected || (system.matches ? 'dark' : 'light'));
themeSwitch?.addEventListener('click', event => {
  const btn = event.target.closest('[data-theme-value]');
  if (!btn) return;
  selected = btn.dataset.themeValue === 'dark' ? 'dark' : 'light';
  setTheme(selected);
  try { localStorage.setItem('knowledge-theme', selected); } catch {}
});
system.addEventListener('change',e=>{if(!selected) setTheme(e.matches ? 'dark' : 'light');});
render();
