// Pages serves the initial snapshot. The default branch holds the current feed
// even when an Actions commit does not trigger a new Pages build.
const host = document.querySelector('[data-security-feed]');
const list = host.querySelector('.feed-list');
const category = host.querySelector('select');
const more = host.querySelector('.feed-more');
const count = host.querySelector('.feed-count');
const preview = !category;
let items = [];
let limit = preview ? 3 : 20;

function row(item) {
  const li = document.createElement('li');
  const meta = document.createElement('small');
  meta.textContent = [item.published.substring(0, 10), item.source, item.category].join(' · ');
  const link = document.createElement('a');
  link.href = item.url;
  link.textContent = item.title;
  li.append(meta, link);
  return li;
}

function render() {
  const selected = category?.value;
  const filtered = items.filter(item => !selected || item.category === selected);
  list.replaceChildren(...filtered.slice(0, limit).map(row));
  if (count) count.textContent = filtered.length + '건';
  if (more) more.hidden = filtered.length <= limit;
}

async function refresh() {
  const endpoint = 'https://raw.githubusercontent.com/rlarbfbd/rlarbfbd.github.io/main/security-feed.json';
  for (const url of [endpoint, 'security-feed.json']) {
    try {
      const response = await fetch(url, {cache: 'no-cache', signal: AbortSignal.timeout(12000)});
      if (!response.ok) continue;
      const latest = await response.json();
      if (!Array.isArray(latest) || !latest.length ||
          !latest.every(i => typeof i.title === 'string' && typeof i.published === 'string' && /^https:\/\//.test(i.url))) continue;
      items = latest;
      if (category) category.disabled = false;
      render();
      return;
    } catch {
      // A cached deployment still provides headlines if a provider is offline.
      if (items.length) return;
    }
  }
}
category?.addEventListener('change', () => { limit = 20; render(); });
more?.addEventListener('click', () => { limit += 20; render(); });
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 300000);
