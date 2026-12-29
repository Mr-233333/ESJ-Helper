import { preflight } from '../scripts/acceptance/authenticated.mjs';
import { blocked, mapThree } from './reader.mjs';
import { imageAddress, illustrations, approvedAnimation } from './images.mjs';
import { origin, pathFor, saint, childhood } from './plan.mjs';

// These projections run on a blank, offline observer. No site page is mounted.
// The only rich projection is the approved synopsis, stripped of active content.
export function catalog({ html, url, book, synopsis, selectedPath }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('.book-detail h2')?.textContent.trim();
  if (!title) return { reason:'CATALOG_TITLE' };
  if (doc.querySelector('#oops,form[action*="/my/login"]')) return { reason:'CATALOG' };
  const base = new URL(url);
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    const href = node.getAttribute('href') || node.content;
    if (!href || URL.parse(href, url)?.href !== url) return { reason:'CANONICAL' };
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
    const href = a.getAttribute('href');
    const link = URL.parse(href, url);
    if (!link) {
      if (selectedPath && !href.includes(selectedPath)) continue;
      return { reason:'CATALOG_LINK' };
    }
    if (link.origin !== base.origin || !link.pathname.startsWith('/forum/' + book + '/')) continue;
    // AUTH12 has no positional checks. Project only its approved chapter.
    if (selectedPath && link.pathname !== selectedPath) continue;
    if (link.search || link.username || link.password || link.hash) return { reason:'CATALOG_LINK' };
    const path = [];
    for (let g = a.closest('details'); g && groups.includes(g); g = g.parentElement.closest('details')) {
      path.unshift({ label: g.querySelector(':scope > summary')?.textContent.trim(), index: groups.indexOf(g) });
    }
    links.push({ path, subsection: sections.get(parent), href: link.pathname,
      title: (a.textContent.trim() || a.dataset.title || '').trim() });
  }
  if (!synopsis) return { title, links };
  // The one approved introduction is projected as data, never as a live site document.
  const sources = doc.querySelectorAll('#details .description');
  if (sources.length !== 1) return { reason:'INTRO_MISSING' };
  const [source] = sources;
  source.querySelectorAll('script,style,iframe,link,object,embed,noscript,template,form,[hidden],svg,math,picture,video,audio,textarea,title,xmp').forEach(n => n.remove());
  if (!source.querySelector('details > summary')) return { reason:'INTRO_FOLD' };
  // Match the reviewed editor markup before author classes are stripped.
  const targets = [...source.querySelectorAll('img.fr-dib.fr-fic')].filter(n => n.style.width === '300px');
  if (targets.length !== 1) return { reason:'INTRO_TARGET' };
  const [img] = targets;
  const src = img.dataset.original || img.dataset.src || img.getAttribute('src');
  const image = src && URL.parse(src, url)?.href;
  if (!image) return { reason:'IMAGE_URL' };
  for (const node of source.querySelectorAll('*')) {
    if (node.matches('img') && node !== img) { node.remove(); continue; }
    if (!node.matches('div,p,span,details,summary,b,i,em,strong,br,hr,img,a,blockquote,ul,ol,li,center,font')) {
      node.replaceWith(...node.childNodes);
      continue;
    }
    for (const name of node.getAttributeNames()) {
      if (name === 'open' && node.matches('details')) continue;
      if (name === 'style' && !/url|@|var\(|expression|\\/i.test(node.getAttribute(name))) continue;
      node.removeAttribute(name);
    }
  }
  if (!source.contains(img)) return { reason:'INTRO_SANITIZE' };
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
    const paths = ids.map(id => pathFor(book, id));
    const synopsis = book === childhood;
    if (synopsis && (ids.length !== 1 || ids[0] !== '637588')) throw blocked('CATALOG');
    if (!books.has(book)) {
      const detail = await read(pathFor(book));
      const selectedPath = synopsis ? paths[0] : undefined;
      let value;
      try { value = await page.evaluate(catalog, { ...detail, book, synopsis, selectedPath }); }
      catch { throw blocked('CATALOG_PARSE'); }
      if (!value?.links) throw blocked(value?.reason || 'CATALOG');
      books.set(book, value);
    }
    const { title, links, intro } = books.get(book);
    const entries = selectEntries(sample, links, paths);
    if (synopsis) {
      if (!intro) throw blocked('CATALOG');
      addresses.add(imageAddress(intro.image).href);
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
  const images = await illustrations(addresses);
  const sample = selections.find(s => s.intro);
  if (sample && !approvedAnimation(images.find(i => i.url === sample.intro.image))) {
    progress.sample = sample.id;
    throw blocked('SAMPLE_CHANGED');
  }
  return { chapters, selections, images };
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
