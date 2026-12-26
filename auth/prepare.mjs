import { preflight } from '../scripts/acceptance/authenticated.mjs';
import { blocked, mapThree } from './reader.mjs';
import { illustrations } from './images.mjs';
import { origin, pathFor, saint, childhood } from './plan.mjs';

// These projections run on a blank, offline observer. No site page is mounted.
// The only rich projection is the approved synopsis, stripped of active content.
export function catalog({ html, url, book, synopsis }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('.book-detail h2')?.textContent.trim();
  if (!title || doc.querySelector('#oops,form[action*="/my/login"]')) return;
  const base = new URL(url);
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    if (new URL(node.getAttribute('href') || node.content, url).href !== url) return;
  }
  const groups = [...doc.querySelectorAll('#chapterList details')];
  const links = [];
  const sections = new Map();
  for (const a of doc.querySelectorAll('#chapterList p.non, #chapterList a[href]')) {
    const parent = a.closest('details');
    if (a.matches('p.non')) {
      if (!a.querySelector('a[href]')) sections.set(parent, a.textContent.trim());
      continue;
    }
    const link = new URL(a.getAttribute('href'), url);
    if (link.origin !== base.origin || !link.pathname.startsWith('/forum/' + book + '/')) continue;
    if (link.search || link.username || link.password || link.hash) return;
    const path = [];
    for (let g = a.closest('details'); g && groups.includes(g); g = g.parentElement.closest('details')) {
      path.unshift({ label: g.querySelector(':scope > summary')?.textContent.trim(), index: groups.indexOf(g) });
    }
    links.push({ path, subsection: sections.get(parent), href: link.pathname,
      title: (a.textContent.trim() || a.dataset.title || '').trim() });
  }
  if (!synopsis) return { title, links };
  // The one approved introduction is projected as data, never as a live site document.
  const source = doc.querySelector('#details .description');
  if (!source || !source.querySelector('details > summary') || source.querySelectorAll('img').length !== 1) return;
  const img = source.querySelector('img');
  const src = img.dataset.original || img.dataset.src || img.getAttribute('src');
  if (!src) return;
  const image = new URL(src, url).href;
  source.querySelectorAll('script,style,iframe,link,object,embed,noscript,template,form,[hidden],svg,math').forEach(n => n.remove());
  for (const node of [source, ...source.querySelectorAll('*')]) {
    if (!node.matches('div,p,span,details,summary,b,i,em,strong,br,hr,img,a,blockquote,ul,ol,li,center,font')) return;
    for (const name of node.getAttributeNames()) {
      if (name === 'open' && node.matches('details')) continue;
      if (name === 'style' && !/url|@|var\(|expression|\\/i.test(node.getAttribute(name))) continue;
      node.removeAttribute(name);
    }
  }
  if (!source.contains(img)) return;
  img.dataset.src = image;
  return { title, links, intro:{ image, html:source.innerHTML } };
}

export function extract({ html, url, check }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const { body, state } = window.inspectChapter(doc);
  if (state !== 'readable' || !window.matchesChapter(doc, url) || doc.querySelector('#oops') ||
      body.querySelector('form,input,button,[role=alert]')) return { reason: 'UNREADABLE' };
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    if (new URL(node.getAttribute('href') || node.content, url).href !== url) return { reason: 'CANONICAL' };
  }
  body.querySelectorAll('script,iframe,object,embed,noscript,template,[hidden]').forEach(n => n.remove());
  const images = [...body.querySelectorAll('img:not(.decrypt_hack):not(#decrypt_hack)')].map(node => {
    const src = node.getAttribute('src') || node.getAttribute('data-src') || node.getAttribute('data-original');
    return src && new URL(src, url).href;
  });
  if (check.images !== 'unknown' && Boolean(images.length) !== check.images) return { reason: 'ARTWORK' };
  if (url.endsWith('/1711139277/268402.html') && images.length !== 3) return { reason: 'THREE_IMAGES' };
  const prose = body.cloneNode(true);
  prose.querySelectorAll('style,link').forEach(n => n.remove());
  if (!images.length && !(prose.textContent.match(/[\p{L}\p{N}]/gu)?.length >= 20)) return { reason: 'TEXT' };
  // A declaration on an empty wrapper does not bind chapter text. Only
  // classify a negative when the *same response* proves all of these facts.
  let dangling = false;
  if (check.text === 'inspect') {
    const targets = [body, ...body.querySelectorAll('[style]')].filter(n =>
      /^['"]?EncryptedFont['"]?\s*,\s*sans-serif$/i.test(n.style.fontFamily));
    const missing = !/decrypt_hack|data:text\/css|@font-face|data:font\//i.test(html);
    if (missing && targets.some(el => /[^\s\u200b]/u.test(el.textContent))) {
      if (targets.length !== 1 || html.match(/EncryptedFont/gi)?.length !== 1 ||
          body.querySelector('link[rel~=stylesheet]') || !prose.querySelector('p')) return { reason: 'FONT_EVIDENCE' };
      dangling = true;
    }
  }
  // The fixed event carrier remains inert response data for DOMParser only.
  for (const el of [body, ...body.querySelectorAll('*')]) {
    for (const name of el.getAttributeNames()) {
      if (/^on/i.test(name) && !(name === 'onerror' && el.matches('img.decrypt_hack,img#decrypt_hack'))) el.removeAttribute(name);
    }
  }
  const styles = [...doc.querySelectorAll('style,link[rel=stylesheet]')].filter(el =>
    !body.contains(el) && (el.localName === 'style' ? /@font-face/.test(el.textContent) :
      /^data:text\/css/i.test(el.getAttribute('href')))).map(el => el.outerHTML).join('');
  const previous = body.previousElementSibling;
  const h2 = previous?.matches('div.entry-navigation') ? previous.previousElementSibling : previous;
  const heading = h2?.matches('h2:not([hidden])') ? h2.textContent.trim() : '';
  const title = doc.createElement('h2');
  title.textContent = heading;
  const prefix = heading ? title.outerHTML + (previous === h2 ? '' : '<div class="entry-navigation"></div>') : '';
  return { images, dangling, heading, html: '<!doctype html><head>' + styles + '</head><body>' + prefix + body.outerHTML + '</body>' };
}

export async function prepare(page, fetchPage, exports, progress = {}) {
  progress.phase?.('preflight');
  progress.sample = 'PREFLIGHT';
  const audit = await preflight(page, fetchPage);
  if (audit.status !== 'PASS') throw Object.assign(new Error(), { status: audit.status });
  const read = async path => {
    const url = origin + path;
    const result = await fetchPage(url);
    if (result.status === 401 || result.redirect?.startsWith(origin + '/my/login')) {
      throw Object.assign(new Error(), { status: 'AUTH_REQUIRED' });
    }
    if (result.status >= 500 || result.status === 408) throw Object.assign(new Error(), { network: true });
    if (result.status !== 200 || result.challenge || result.redirect) throw blocked();
    return { html: result.html, url };
  };
  progress.phase?.('catalogs');
  const books = new Map(), chapters = {}, selections = [], addresses = new Set();
  for (const sample of exports) {
    progress.sample = sample.id;
    const { book, ids } = sample;
    if (!books.has(book)) {
      const value = await page.evaluate(catalog, { ...await read(pathFor(book)), book, synopsis:book === childhood });
      if (!value) throw blocked('CATALOG');
      books.set(book, value);
    }
    const { title, links, intro } = books.get(book);
    const paths = ids.map(id => pathFor(book, id));
    const entries = selectEntries(sample, links, paths);
    if (book === childhood) {
      if (!intro || ids.length !== 1 || ids[0] !== '637588') throw blocked('CATALOG');
      addresses.add(intro.image);
    }
    selections.push({ ...sample, title, entries, intro });
  }
  progress.phase?.('chapters');
  const unique = new Map();
  for (const sample of selections) for (const [i, entry] of sample.entries.entries()) {
    // Repeated ranges share the same catalog entry.
    if (!unique.has(entry.href)) unique.set(entry.href, {
      entry, check: sample.checks[i], slot: sample.id + '.' + (i + 1),
    });
  }
  const jobs = [...unique.values()];
  const projections = await mapThree(jobs, async ({ entry, check }) => {
    const projected = await page.evaluate(extract, { ...await read(entry.href), check });
    if (!projected?.html) throw blocked(projected?.reason);
    return projected;
  }, job => { progress.sample = job.slot; });
  for (const [i, projected] of projections.entries()) {
    const { entry } = jobs[i];
    for (const address of projected.images) addresses.add(address);
    entry.heading = projected.heading;
    if (entry.href.startsWith('/forum/' + saint + '/') && !entry.heading) throw blocked('TEXT');
    entry.images = projected.images;
    entry.dangling = projected.dangling;
    chapters[entry.href] = projected.html;
  }
  progress.phase?.('images');
  progress.sample = 'IMAGES';
  return { chapters, selections, images: await illustrations(addresses) };
}

export function selectEntries(sample, links, paths = sample.ids.map(id => pathFor(sample.book, id))) {
  const normalize = label => label.replaceAll('貧', '贫').replaceAll('话', '話').replace(/\s+/g, '');
  return sample.checks.map(({ pos, groups }, i) => {
    const entry = pos === null ? links.find(e => e.href === paths[i]) : links[pos - 1];
    if (!entry?.title || entry.href !== paths[i] || links.filter(e => e.href === entry.href).length !== 1) throw blocked('POSITION');
    if (sample.book === childhood && sample.ids[i] === '637588' && pos === null) return entry;
    const labels = entry.path.map(g => g.label);
    if (sample.book === saint) {
      if (!entry.subsection || labels.length !== 1) throw blocked('GROUP');
      labels.push(entry.subsection);
    }
    if (labels.length !== groups.length || labels.some((label, j) => !label || normalize(label) !== normalize(groups[j]))) throw blocked('GROUP');
    return entry;
  });
}
