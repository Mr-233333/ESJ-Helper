import assert from 'node:assert/strict';
import test from 'node:test';
import { hash, identity, verifyCandidate, verifySource } from './identity.mjs';
import { origin, plan } from './plan.mjs';
import { readOnly } from './reader.mjs';
import { audit, blockedAt, failureStatus, report } from './run.mjs';

const commit = 'a'.repeat(40), trusted = 'b'.repeat(40);
const bytes = Buffer.from('// @version 2.7.1-beta.1\nconst v="2.7.1-beta.1"');
const input = { level: 'beta', source: '14', source_attempt:'1', commit, digest: hash(bytes) };
const repo = { full_name: 'Mr-233333/ESJ-Helper' }, actor = { login: 'Mr-233333' };
const run = { repository: repo, head_repository: repo, id: 14, run_attempt: 1, actor, triggering_actor: actor,
  path: '.github/workflows/beta-acceptance.yml', head_branch: 'dev', head_sha: commit, event: 'workflow_dispatch', status: 'in_progress' };
const jobs = ['Build checks', 'Unified acceptance result', 'AUTH beta ' + input.digest + ' / Trusted check'].map((name, i) =>
  ({ name, run_attempt: 1, run_id: 14, head_sha: commit, conclusion: i < 2 ? 'success' : null, status: i < 2 ? 'completed' : 'in_progress' }));
const signed = { sha: commit, author: actor, commit: { verification: { verified: true } } };

test('Stable verifies header, runtime and debug versions against the isolated digest', () => {
  const v = '2.7.2-beta.1';
  const beta = '// @version ' + v + '\nvar x="' + v + '",u="https://update.sleazyfork.org/";' +
    'function compile(p,v="' + v + '"){let old=p?.schemaVersion===1;}';
  const stable = s => Buffer.from(s.replaceAll(v, '2.7.2'));
  for (const level of ['stable', 'stable-drill']) {
    const check = (s, digest = hash(stable(s))) => verifyCandidate({ ...input, level, digest }, Buffer.from(s));
    assert.deepEqual(check(beta), stable(beta));
    for (const bad of [beta.split('function')[0], beta + v, beta.replace('schemaVersion', 'other')]) {
      assert.throws(() => check(bad));
    }
    assert.throws(() => check(beta + 'changed', hash(stable(beta))));
  }
});

test('Reject forged runs, reports, attempts and candidate substitution', () => {
  verifySource(input, run, jobs, signed);
  verifyCandidate(input, bytes);
  for (const override of [{ source: '1/../../' }, { source_attempt:'0' }, { source_attempt:'01' }, { source_attempt:'1e2' }, { commit: '../dev' }, { level: 'x' }, { url: origin }, { ref: 'main' }]) {
    assert.throws(() => identity({ ...input, ...override }));
  }
  for (const override of [{ run_attempt: 2 }, { event: 'pull_request' }, { path: 'fake' }, { head_branch: 'main' },
    { actor: { login: 'other' } }, { triggering_actor: { login:'other' } }, { head_sha: trusted }, { id: 15 }]) {
    assert.throws(() => verifySource(input, { ...run, ...override }, jobs, signed));
  }
  for (const fake of [[], [...jobs, jobs[2]], jobs.slice(0, 2), jobs.slice(1), jobs.map(j => ({ ...j, conclusion: 'failure' }))]) {
    assert.throws(() => verifySource(input, run, fake, signed));
  }
  assert.throws(() => verifySource({ ...input, level: 'stable' }, run, jobs, signed));
  assert.throws(() => verifyCandidate({ ...input, digest: '0'.repeat(64) }, bytes));
  assert.throws(() => verifyCandidate(input, Buffer.from('corrupt')));
  assert.throws(() => report(input, trusted, 'PASS\n::warning::sample', 1));
  assert.throws(() => report({ ...input, level: 'stable-drill' }, trusted, 'PASS', 1));
  for (const status of ['BLOCKED', 'FAIL', 'SKIP', 'NETWORK_ERROR', 'AUTH_REQUIRED']) {
    assert.deepEqual(report(input, trusted, status, 1).passed, []);
  }
  const counts = { inspection: 'NONE', compressed: 2, kept: 1, images: 3 };
  assert.throws(() => report(input, trusted, 'PASS', 1, { ...counts, inspection: 'forged' }));
  const stable = report({ ...input, level: 'stable-drill' }, trusted, 'PASS', 1,
    { ...counts, inspection: 'MISSING_SOURCE', images: 31 });
  assert.deepEqual([stable.chapters, stable.exported, stable.rejected, stable.epubs, stable.txts], [21,20,1,9,1]);
  const result = report(input, trusted, 'PASS', 1, counts);
  assert.deepEqual([result.epubs, result.chapters, result.passed.length], [3, 4, 6]);
});

test('A native login job rerun reuses successful guest jobs from the same run', () => {
  for (const level of ['beta', 'stable']) {
    const retry = { ...input, level, source_attempt:'3' };
    const running = { ...run, run_attempt:3, path:'.github/workflows/' + level + '-acceptance.yml' };
    const auth = { ...jobs[2], name:'AUTH ' + level + ' ' + input.digest + ' / Trusted check' };
    const current = { ...auth, run_attempt:3 };
    const history = [...jobs.slice(0,2), { ...auth, status:'completed', conclusion:'failure' }, current];
    assert.equal(verifySource(retry, running, history, signed), level + '-acceptance.yml');
    assert.equal(report(retry, trusted, 'NETWORK_ERROR', 1).sourceAttempt, 3);
    assert.throws(() => verifySource({ ...retry, source_attempt:'2' }, running, history, signed));
    assert.throws(() => verifySource(retry, running, history.slice(0,-1), signed));
    assert.throws(() => verifySource(retry, running, [...history, current], signed));
    assert.throws(() => verifySource(retry, running, [...history, { ...jobs[1], run_attempt:2, conclusion:'failure' }], signed));
    for (const wrong of [{ run_id:15 }, { head_sha:trusted }, { run_attempt:4 }, { status:'queued' }]) {
      assert.throws(() => verifySource(retry, running, [...history.slice(0,-1), { ...current, ...wrong }], signed));
    }
  }
});

test('Session reader denies unexpected origins, paths, redirects, repeated transfers and expired cookies', async () => {
  const { allowed } = plan('beta');
  assert.deepEqual([...allowed].slice(0,4), ['/my', '/my/', '/detail/1796840387.html', '/forum/1796840387/633826.html']);
  const cookie = { name: 'test', domain: 'www.esjzone.one', value: 'fixture-only', path: '/', expires: -1 };
  const state = c => JSON.stringify({ origins: [], cookies: [c] });
  for (const invalid of [null, '', state({ ...cookie, expires: 1 }), state({ ...cookie, domain: 'other' })]) {
    assert.throws(() => readOnly(invalid, allowed), { status: 'AUTH_REQUIRED' });
  }
  let calls = 0;
  const read = readOnly(state(cookie), allowed, async () => { calls++; return { html: 'fixture' }; });
  for (const invalid of ['http://www.esjzone.one/my', origin + '/my?x', origin + '/my/../my', origin + '/forum/1711139277/282156.html',
    origin + '.invalid/my', 'file:///etc/hosts']) await assert.rejects(read(invalid), { status: 'BLOCKED' });
  await Promise.all([read(origin + '/my'), read(origin + '/my')]);
  assert.equal(calls, 1);
  const redirect = readOnly(state(cookie), allowed, async () => ({ redirect: 'https://invalid.example/' }));
  await assert.rejects(redirect(origin + '/my'), { status: 'BLOCKED' });
});

test('An unexpected address, challenge, timeout or expired account stops the preflight', async () => {
  const { preflight } = await import('../scripts/acceptance/authenticated.mjs');
  for (const [response, expected] of [[{ challenge: true }, 'BLOCKED'], [{ status: 401 }, 'AUTH_REQUIRED'],
    [{ status: 408 }, 'NETWORK_ERROR'], [{ status: 302, redirect: 'https://other.invalid/' }, 'BLOCKED']]) {
    let calls = 0;
    const output = await preflight({ evaluate: async () => {} }, async () => {
      calls++;
      return { ...response, html: 'NEVER_LOG_BODY' };
    });
    assert.equal(calls, 1);
    assert.equal(output.status, expected);
    assert(!JSON.stringify(output).includes('NEVER_LOG_BODY'));
  }
});

test('Preflight failures keep their classification without crediting any AUTH checks', async () => {
  const { prepare } = await import('./prepare.mjs');
  for (const [status, expected] of [[408, 'NETWORK_ERROR'], [503, 'NETWORK_ERROR'], [403, 'BLOCKED'], [401, 'AUTH_REQUIRED']]) {
    await assert.rejects(prepare({ evaluate: async () => {} }, async () => ({ status }), []), error => {
      const result = report(input, trusted, failureStatus(error), 1);
      assert.equal(result.status, expected);
      assert.deepEqual(result.passed, []);
      return true;
    });
  }
  assert.equal(failureStatus({ network: true }), 'NETWORK_ERROR');
  for (const error of [new Error(), { status: 'unknown' }, { status: 'PASS' }]) assert.equal(failureStatus(error), 'FAIL');
});

test('Trusted acceptance retries only NETWORK_ERROR once with fresh state for the same candidate', async () => {
  const state = 'synthetic session';
  const passed = { inspection:'NONE', images:3, compressed:1, kept:0 };
  const network = { network:true };
  const blocked = { status:'BLOCKED', reason:'IMAGE_HOST', imageHost:'unapproved.example' };
  const auth = { status:'AUTH_REQUIRED' };
  const failed = new Error('Synthetic exception');
  for (const [outcomes, expected] of [
    [['PASS'], 'PASS'], [[blocked], 'BLOCKED'], [[auth], 'AUTH_REQUIRED'], [[failed], 'FAIL'],
    [[{ status:'NETWORK_ERROR' }, 'PASS'], 'PASS'], [[network, network], 'NETWORK_ERROR'],
    [[network, blocked], 'BLOCKED'], [[network, auth], 'AUTH_REQUIRED'], [[network, failed], 'FAIL'],
  ]) {
    const calls = [];
    const result = await audit(input, state, async (candidate, session, counters, progress) => {
      const attempt = calls.length;
      calls.push([candidate, session, { ...counters }, progress.sample]);
      if (outcomes[attempt] !== 'PASS') {
        progress.sample = attempt === 0 ? 'AUTH04' : 'IMAGES';
        progress.phase(attempt === 0 ? 'catalogs' : 'images');
        throw outcomes[attempt] ?? failed;
      }
      progress.phase('sandbox');
      Object.assign(counters, passed);
      return 'PASS';
    });
    assert.deepEqual(calls, outcomes.map(() => [input, state, {}, undefined]));
    assert.equal(result.status, expected);
    const evidence = report(input, trusted, result.status, 1, result.counters);
    assert.equal(evidence.attempt, 1);
    assert.equal(evidence.passed.length, expected === 'PASS' ? 6 : 0);
    if (outcomes.length === 2) assert(!Object.hasOwn(result.phaseMs, 'catalogs'));
    if (expected === 'BLOCKED') assert.equal(result.progress.reason, 'IMAGE_HOST');
  }
});

test('Fixed groups and positions, no intervening or locked chapters, bounded anonymous images', async () => {
  const { imageAddress, illustrations } = await import('./images.mjs');
  const { selectEntries } = await import('./prepare.mjs');
  const { allowed, exports: samples } = plan('stable-drill');
  assert.deepEqual(plan('stable').exports, samples);
  assert.equal(allowed.size, 27);
  assert(![...allowed].some(url => url.includes('282156')));
  assert.deepEqual(samples.map(s => s.checks.map(c => c.pos)), [
    [1,2,3,4,5], [612,613,614,615], [738], [739], [6], [1,2,3,4,5,6], [12], [100], [null], [1,2,3],
  ]);
  const links = samples[0].ids.map((id, i) => ({ title: 'fixture', href: '/forum/1796840387/' + id + '.html',
    path: [{ label: '第一卷' }], subsection: i === 4 ? '3.黑死病' : i ? '2.貧民窟的天使' : '1.序章' }));
  selectEntries(samples[0], links);
  assert.throws(() => selectEntries(samples[0], links.toReversed()));
  links[1].subsection = '1.序章';
  assert.throws(() => selectEntries(samples[0], links));
  for (const bad of ['http://images.novelpia.com/a.png','https://other.invalid/a.jpg','https://sub.images.novelpia.com/a.jpg',
    'https://u@images.novelpia.com/a.png','https://images.novelpia.com:444/a.jpg','https://images.novelpia.com/a.png?token=bad',
    'https://127.0.0.1/a.png','https://images.novelpia.com/../a.png']) assert.throws(() => imageAddress(bad));
  let calls = 0;
  const read = async (...args) => {
    calls++;
    assert.equal(args.length, 2);
    assert(args[1] <= 30000);
    return { bytes: Buffer.from('fixture'), mime: 'image/png' };
  };
  const url = 'https://images.novelpia.com/a.png';
  await assert.rejects(illustrations(new Set([url, 'https://other.invalid/b.png']), read));
  await assert.rejects(illustrations(new Set(Array.from({ length: 37 }, (_, i) => url + i + '.png')), read));
  await illustrations(new Set([url, url]), read);
  assert.equal(calls, 1);
});

test('AUTH12 checks the reviewed animation metadata before isolated decoding', async () => {
  const { approvedAnimation } = await import('./images.mjs');
  const bytes = Buffer.alloc(359028);
  bytes.write('RIFF');
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WEBPVP8X', 8);
  bytes.writeUInt32LE(10, 16);
  bytes[20] = 2;
  bytes.writeUIntLE(599, 24, 3);
  bytes.writeUIntLE(199, 27, 3);
  for (let i = 0; i < 46; i++) bytes.write('ANMF', 30 + 8 * i);
  bytes.writeUInt32LE(bytes.length - 30 - 8 * 46, 30 + 8 * 45 + 4);
  const matches = () => approvedAnimation({ mime:'image/webp', payload:bytes.toString('base64') });
  assert(matches());
  bytes[24]--;
  assert(!matches());
  bytes[24]++;
  bytes.write('JUNK', 30);
  assert(!matches());
  assert.equal(blockedAt('stable-drill', 'AUTH12', 'SAMPLE_CHANGED'), 'AUTH12/SAMPLE_CHANGED');
});

test('Offline DOM distinguishes p.non from details and a font declaration from a text binding', async () => {
  const { catalog, extract, selectEntries } = await import('./prepare.mjs');
  const { inspectChapter } = await import('../src/site/chapter-status.js');
  const { matchesChapter } = await import('../src/site/password-frame.js');
  const { createRequire } = await import('node:module');
  const { chromium } = createRequire(new URL('../tests/offline/package.json', import.meta.url))('playwright');
  const browser = await chromium.launch({ env: { PATH: process.env.PATH, HOME: process.env.HOME } });
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    await page.evaluate('window.inspectChapter = (' + inspectChapter + ');window.matchesChapter = (' + matchesChapter + ');');
    const sample = plan('beta').exports[0];
    const { links } = await page.evaluate(catalog, { book: sample.book, url: origin + '/detail/1796840387.html',
      html: '<div class="book-detail"><h2>fixture</h2></div><div id="chapterList"><details><summary>第一卷</summary>' +
        '<p class="non">1.序章</p><a href="/forum/1796840387/633826.html">1</a><p class="non">2.贫民窟的天使</p>' +
        '<a href="/forum/1796840387/633997.html">2</a><p class="non">6</p></details></div>' });
    assert.equal(selectEntries(sample, links)[1].path.length, 1);
    const target = '<img class="fr-dib fr-fic" style="width:300px;max-width:100%;height:auto" ' +
      'src="https://images.novelpia.com/a.webp" onerror="bad()">';
    const intro = (body, head = '<h2>fixture</h2>', rows = '', selectedPath) => page.evaluate(catalog, {
      synopsis:true, book:'1724568952', url:origin + '/detail/1724568952.html', selectedPath,
      html:'<div class="book-detail">' + head + '</div><div id="details">' + body + '</div>' +
        '<div id="chapterList">' + rows + '</div>' });
    const fold = content => '<div class="description"><details open><summary>標題</summary>' +
      '<section onclick="bad()"><b>內容</b><script>bad()</script>' + content + '</section></details></div>';
    const { imageAddress } = await import('./images.mjs');
    const projected = (await intro(fold('<img src="https://other.invalid/unrelated">' + target))).intro;
    assert.equal(imageAddress(projected.image).pathname, '/a.webp');
    assert.match(projected.html, /<details open=""><summary>標題<\/summary><b>內容<\/b>/);
    assert.doesNotMatch(projected.html, /script|bad|onerror|onclick|unrelated|section/);
    for (const [body, code, head] of [
      ['', 'CATALOG_TITLE', ''], ['', 'CANONICAL', '<h2>x</h2><link rel="canonical" href="https://[">'],
      ['', 'INTRO_MISSING'], ['<div class="description">' + target + '</div>', 'INTRO_FOLD'],
      [fold('<form>' + target + '</form>'), 'INTRO_TARGET'], [fold(target + target), 'INTRO_TARGET'],
      [fold(target.replace('300px', '50px')), 'INTRO_TARGET'], [fold(target.replace('https://', 'https://[')), 'IMAGE_URL'],
    ]) {
      assert.deepEqual(await intro(body, head), { reason:code });
      assert.equal(blockedAt('stable-drill', 'AUTH12', code), 'AUTH12/' + code);
    }
    // AUTH12 selects one approved chapter by identity and does not use surrounding positions.
    const introSample = plan('stable').exports.find(s => s.id === 'AUTH12');
    const selectedPath = '/forum/1724568952/637588.html';
    const anchor = href => '<a href="' + href + '">章名</a>';
    const selectIntro = async rows => {
      const projection = await intro(fold(target), undefined, rows, selectedPath);
      return projection.reason ?? selectEntries(introSample, projection.links)[0].href;
    };
    const unrelated = anchor('/forum/1724568952/999999.html?sort=asc#chapter') + anchor('https://[bad');
    assert.equal(await selectIntro(unrelated + anchor(selectedPath)), selectedPath);
    for (const href of [selectedPath + '?session=fixture', selectedPath + '#chapter',
      'https://name:fixture@www.esjzone.one' + selectedPath, 'https://[bad' + selectedPath]) {
      assert.equal(await selectIntro(anchor(href) + anchor(selectedPath)), 'CATALOG_LINK');
    }
    await assert.rejects(selectIntro(unrelated), { reason:'POSITION' });
    await assert.rejects(selectIntro(anchor(selectedPath).repeat(2)), { reason:'POSITION' });
    assert.deepEqual(await intro(fold(target), undefined, unrelated), { reason:'CATALOG_LINK' });
    const external = await intro(fold(target.replace('images.novelpia.com', 'other.invalid')));
    assert.throws(() => imageAddress(external.intro.image), { reason:'IMAGE_HOST' });
    const inspect = text => page.evaluate(extract, { check: { text: 'inspect', images: false },
      url: origin + '/forum/1747656708/527636.html',
      html: '<h2>真實章名</h2><div class="entry-navigation"></div><div class="forum-content"><span style="font-family:EncryptedFont,sans-serif">' + text +
        '</span><p>這是足夠長的普通正文對照，僅供離線測試使用。</p></div>' });
    assert.equal((await inspect(' ')).heading, '真實章名');
    assert.equal((await inspect(' ')).dangling, false);
    assert.equal((await inspect('正文')).dangling, true);
    const artwork = n => page.evaluate(extract, { check: { text: 'unknown', images: true },
      url: origin + '/forum/1711139277/268402.html', html: '<div class="forum-content">' +
        '<img src="https://images.novelpia.com/fixture.jpg">'.repeat(n) + '</div>' });
    assert.deepEqual(await artwork(2), { reason: 'THREE_IMAGES' });
    assert.equal((await artwork(3)).images.length, 3);
  } finally { await browser.close(); }
});

test('No Alpha login path or prior evidence substitution, host diagnostics stay bounded', () => {
  assert.throws(() => identity({ ...input, level:'alpha' }));
  assert.throws(() => plan('alpha'));
  assert.throws(() => report(input, trusted, 'BLOCKED', 1, { imageHost:'bad.invalid/private' }));
  assert.equal(report(input, trusted, 'BLOCKED', 1, { imageHost:'other.invalid' }).imageHost, 'other.invalid');
  assert.throws(() => report(input, trusted, 'PASS', 1, { inspection:'NONE', kept:1, compressed:0, images:2 }));
});

test('Octet-stream requires a recognized raster on the exact approved host', async () => {
  const { illustrations } = await import('./images.mjs');
  const url = 'https://images.novelpia.com/fixture';
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVQI12P8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==', 'base64');
  const sample = (bytes, address = url) => illustrations(new Set([address]), async () =>
    ({ mime: 'application/octet-stream', bytes }));
  assert.deepEqual(await sample(png), [{ url, mime: 'image/png', payload: png.toString('base64') }]);
  for (const bytes of [png.subarray(0, -12), Buffer.from('<html>challenge</html>'), Buffer.from('<svg/>')]) {
    await assert.rejects(sample(bytes), { status: 'BLOCKED' });
  }
  await assert.rejects(sample(png, 'https://sub.images.novelpia.com/fixture'), { status: 'BLOCKED' });
});

test('Image Chest is exact and chapter-only and still requires safe URLs and raster bytes', async () => {
  const { imageAddress, illustrations } = await import('./images.mjs');
  const url = 'https://cdn.imgchest.com/files/sample.jpg';
  assert.throws(() => imageAddress(url), { reason:'IMAGE_HOST' });
  let reads = 0;
  const read = async (address, timeout) => {
    reads++;
    assert.equal(address.href, url);
    assert(timeout > 0 && timeout <= 30000);
    return { mime:'application/octet-stream', bytes:Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xd9]) };
  };
  for (const forbidden of [url.replace('https:', 'http:'), url.replace('https://', 'https://user:pass@'),
    url.replace('/files/', ':8443/files/'), url.replace('cdn.imgchest.com', 'other.imgchest.com'),
    url.replace('cdn.imgchest.com', 'cdn.imgchest.com.invalid'), url + '?key=synthetic', url + '#sample']) {
    await assert.rejects(illustrations(new Set([url, forbidden]), read), { status:'BLOCKED' });
  }
  assert.equal(reads, 0);
  await assert.rejects(illustrations(new Set([url]), async () =>
    ({ mime:'application/octet-stream', bytes:Buffer.from('<html>not an image</html>') })), { reason:'IMAGE_SIGNATURE' });
  assert.equal((await illustrations(new Set([url, url]), read))[0].mime, 'image/jpeg');
  assert.equal(reads, 1);
});

test('Blocked locations expose only fixed plan slots and reason codes', () => {
  assert.equal(blockedAt('stable-drill', 'AUTH05.4', 'FONT_EVIDENCE'), 'AUTH05.4/FONT_EVIDENCE');
  assert.equal(blockedAt('stable-drill', 'IMAGES', 'IMAGE_SIZE'), 'IMAGES/IMAGE_SIZE');
  assert.equal(blockedAt('beta', 'AUTH11.4', 'private'), 'PREFLIGHT/RESPONSE');
  assert.equal(blockedAt('stable-drill', 'AUTH05.10', 'url\n::warning::'), 'PREFLIGHT/RESPONSE');
});

test('Sampling keeps the reviewed Stable artwork expectations and request set', () => {
  const { exports: samples, allowed } = plan('stable-drill');
  const flags = new Map(samples.flatMap(s => s.ids.map((id, i) => [id, s.checks[i].images])));
  assert.equal(allowed.size, 27);
  assert.equal(flags.size, 21);
  assert.deepEqual(['268326', '268402', '268404', '273316'].map(id => flags.get(id)), [true, true, true, false]);
  assert.deepEqual(plan('stable').exports, samples);
});

test('Sampling serializes preflight and shares ordered chapters across overlapping exports', async () => {
  const { prepare, catalog, extract } = await import('./prepare.mjs');
  const { pathFor } = await import('./plan.mjs');
  const { exports: samples, allowed } = plan('stable-drill');
  const range = samples[0];
  const links = range.ids.map((id, i) => ({ href: pathFor(range.book, id), title: id,
    path: [{ label: range.checks[i].groups[0] }], subsection: range.checks[i].groups[1] }));
  const page = { evaluate(fn, arg) {
    if (fn === catalog) return { title: 'fixture', links };
    if (fn === extract) return { images: [], html: arg.html, heading:'章名' };
    return { status: 'PASS' };
  } };
  const phases = [], reads = [];
  let active = 0, peak = 0;
  const read = readOnly(JSON.stringify({ origins: [], cookies: [
    { name: 'test', domain: new URL(origin).hostname, value: 'fixture', path: '/', expires: -1 },
  ] }), allowed, async path => {
    reads.push(path);
    peak = Math.max(peak, ++active);
    if (phases.at(-1) !== 'chapters') assert.equal(active, 1);
    await new Promise(resolve => setTimeout(resolve, path === links[1].href ? 10 : 1));
    active--;
    return { status: 200, html: path };
  });
  const result = await prepare(page, read, [plan('beta').exports[0], range, samples.at(-1)], { phase: p => phases.push(p) });
  assert.deepEqual(phases, ['preflight', 'catalogs', 'chapters', 'images']);
  assert.deepEqual(reads, ['/my', pathFor(range.book), ...links.map(e => e.href)]);
  assert.deepEqual(Object.values(result.chapters), links.map(e => e.href));
  assert.equal(result.selections[2].entries[1], links[1]);
  assert.equal(peak, 3);
});

test('Sampling validates image addresses before dispatch and preserves ordered results with three reads', async () => {
  const { illustrations } = await import('./images.mjs');
  const urls = Array.from({ length: 7 }, (_, i) => 'https://images.novelpia.com/' + i + '.png');
  let calls = 0, peak = 0, active = 0;
  const read = async (url, timeout) => {
    calls++;
    assert(timeout > 0 && timeout <= 30000);
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, url.href === urls[0] ? 10 : 1));
    active--;
    return { mime: 'image/png', bytes: Buffer.from(url.pathname) };
  };
  await assert.rejects(illustrations(new Set([...urls, 'https://other.invalid/x']), read), { reason: 'IMAGE_HOST' });
  assert.equal(calls, 0);
  const images = await illustrations(new Set([...urls, urls[1]]), read);
  assert.equal(peak, 3);
  assert.equal(calls, urls.length);
  assert.deepEqual(images.map(i => i.url), urls);
  assert.deepEqual(images.map(i => Buffer.from(i.payload, 'base64').toString()), urls.map(u => new URL(u).pathname));
});

test('Sampling drains in-flight reads and reports the first failed slot in manifest order', async () => {
  const { mapThree, blocked } = await import('./reader.mjs');
  const started = [], finished = [];
  let slot;
  await assert.rejects(mapThree([1, 2, 3, 4], async n => {
    started.push(n);
    if (n !== 2) await new Promise(resolve => setImmediate(resolve));
    finished.push(n);
    if (n < 3) throw blocked(n === 1 ? 'ARTWORK' : 'TEXT');
  }, n => { slot = n; }), { status: 'BLOCKED', reason: 'ARTWORK' });
  assert.deepEqual(started, [1, 2, 3]);
  assert.deepEqual(finished.sort(), started);
  assert.equal(slot, 1);
});
