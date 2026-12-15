import { preflight } from '../scripts/acceptance/authenticated.mjs';
import { blocked } from './reader.mjs';
import { origin, pathFor, saint } from './plan.mjs';

// These projections run on a blank, offline observer. No site page is mounted.
// Only text labels and their ancestor paths leave the catalog parser.
function catalog({ html, url, book }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('.book-detail h2')?.textContent.trim();
  if (!title || doc.querySelector('#oops,form[action*="/my/login"]')) return;
  const base = new URL(url);
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    if (new URL(node.getAttribute('href') || node.content, url).href !== url) return;
  }
  const groups = [...doc.querySelectorAll('#chapterList details')];
  const links = [...doc.querySelectorAll('#chapterList a[href]')].map(a => {
    const link = new URL(a.getAttribute('href'), url);
    if (link.origin !== base.origin || link.search || link.username || link.password ||
        !link.pathname.startsWith('/forum/' + book + '/')) return null;
    const path = [];
    for (let g = a.closest('details'); g && groups.includes(g); g = g.parentElement.closest('details')) {
      path.unshift({ label: g.querySelector(':scope > summary')?.textContent.trim(), index: groups.indexOf(g) });
    }
    return { path, href: link.pathname, title: (a.textContent.trim() || a.dataset.title || '').trim() };
  });
  return { title, links };
}

function extract({ html, url }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const { body, state } = window.inspectChapter(doc);
  if (state !== 'readable' || !window.matchesChapter(doc, url) || doc.querySelector('#oops') ||
      body.querySelector('form,input,button,[role=alert]')) return;
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    if (new URL(node.getAttribute('href') || node.content, url).href !== url) return;
  }
  body.querySelectorAll('script,iframe,object,embed,noscript,template,[hidden]').forEach(n => n.remove());
  if (!(body.textContent.match(/[\p{L}\p{N}]/gu)?.length >= 20)) return;
  // The fixed event carrier remains inert response data for DOMParser only.
  for (const el of [body, ...body.querySelectorAll('*')]) {
    for (const name of el.getAttributeNames()) {
      if (/^on/i.test(name) && !(name === 'onerror' && el.matches('img.decrypt_hack,img#decrypt_hack'))) el.removeAttribute(name);
    }
  }
  const styles = [...doc.querySelectorAll('style,link[rel=stylesheet]')].filter(el =>
    !body.contains(el) && (el.localName === 'style' ? /@font-face/.test(el.textContent) :
      /^data:text\/css/i.test(el.getAttribute('href')))).map(el => el.outerHTML).join('');
  return '<!doctype html><head>' + styles + '</head><body>' + body.outerHTML + '</body>';
}

export async function prepare(page, fetchPage, exports) {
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
  const books = new Map(), chapters = {}, selections = [];
  for (const sample of exports) {
    const { book, ids } = sample;
    if (!books.has(book)) {
      const value = await page.evaluate(catalog, { ...await read(pathFor(book)), book });
      if (!value) throw blocked();
      books.set(book, value);
    }
    const { title, links } = books.get(book);
    const paths = ids.map(id => pathFor(book, id));
    const start = links.findIndex(el => el?.href === paths[0]);
    const entries = links.slice(start, start + ids.length);
    if (start < 0 || paths.some((path, i) => entries[i]?.href !== path || !entries[i].title ||
        links.filter(el => el?.href === path).length !== 1)) throw blocked();
    if (book === saint && ids.length === 2 && (!entries[0].path.some(g => g.label === '序章') ||
        !entries[1].path.some(g => /^[貧贫]民窟的天使$/.test(g.label)))) throw blocked();
    selections.push({ ...sample, title, entries });
  }
  for (const sample of selections) for (const { href } of sample.entries) {
    if (chapters[href]) continue;
    const body = await page.evaluate(extract, await read(href));
    if (!body) throw blocked();
    chapters[href] = body;
  }
  return { chapters, selections };
}
