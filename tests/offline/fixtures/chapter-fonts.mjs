// Synthetic container headers for the detector. These carry no glyphs or mappings.
function fontData(format, sfnt = 'OTTO') {
  const data = Buffer.alloc(80);
  if (format === 'ttf') {
    data.writeUInt32BE(0x10000);
    data.writeUInt16BE(1, 4);
    data.write('cmap', 12);
    data.writeUInt32BE(28, 20);
    data.writeUInt32BE(4, 24);
  } else {
    data.write(format === 'woff' ? 'wOFF' : 'wOF2');
    data.write(sfnt, 4);
    data.writeUInt32BE(data.length, 8);
    data.writeUInt16BE(1, 12);
    data.writeUInt32BE(32, 16);
    if (format === 'woff2') {
      data.writeUInt32BE(24, 20);
    } else {
      data.write('cmap', 44);
      data.writeUInt32BE(64, 48);
      data.writeUInt32BE(8, 52);
      data.writeUInt32BE(8, 56);
    }
  }
  return `data:font/${format};base64,${data.toString('base64')}`;
}

const face = (family, url) => `@font-face{font-family:"${family}";src:url("${url}")}`;
const style = css => `<style>${css}</style>`;
const sheet = css => `<link rel="stylesheet" href="data:text/css;base64,${Buffer.from(css).toString('base64')}">`;
const bind = (selector, family) => `${selector}{font-family:"${family}",serif}`;
export const mappedProse = '雲圖軟體與滑鼠';
const chapter = (head, body = `<p><span class="glyphs">${mappedProse}</span></p>`) =>
  `<!doctype html><html><head><title>測試混淆頁 - ESJ Zone</title>${head}</head><body><div class="offcanvas-wrapper">
    <div class="entry-navigation"><a class="view-all" href="/detail/9001.html">目錄</a></div>
    <div class="forum-content">${body}</div></div></body></html>`;
const numeric = '86420';
const ttf = face('EncryptedFont', fontData('ttf'));
const woff = face('EncryptedFont', fontData('woff'));
export const numericStyle = sheet(face(numeric, fontData('woff2')) + bind('.glyphs', numeric));

export const fontSamples = {
  ttf: chapter(style(ttf + bind('.forum-content p', 'EncryptedFont'))),
  woff: chapter(style(woff), `<p style="font-family:EncryptedFont">${mappedProse}</p>`),
  woff2: chapter(numericStyle),
  late: chapter(''),
  unrelated: chapter(style(ttf + bind('.sidebar', 'EncryptedFont')) +
    sheet(face(numeric, fontData('woff2')) + bind('.sidebar', numeric))),
  numericTrueType: chapter(sheet(face(numeric, fontData('woff2', 'true')) + bind('.glyphs', numeric))),
  corrupted: chapter(sheet(face(numeric, 'data:font/woff2;base64,d09GMg==') + bind('.glyphs', numeric))),
  remote: chapter(style(face('EncryptedFont', 'https://fonts.invalid/missing.woff') + bind('.glyphs', 'EncryptedFont'))),
  custom: chapter(style(face('Fixture Sans', fontData('ttf')) + bind('.glyphs', 'Fixture Sans'))),
  numericCustom: chapter(style(face(numeric, fontData('woff2')) + bind('.glyphs', numeric))),
  markerOnly: chapter('', `<p class="my-encrypted-content">${mappedProse}</p>`),
  notranslate: chapter('', `<p class="notranslate">${mappedProse}</p>`),
};

// Hypothetical raw response shapes. The handler is data, never a test setup script.
export const sheetUrl = css => 'data:text/css;base64,' + Buffer.from(css).toString('base64');
export const carrier = css => `<img id="decrypt_hack" src="/placeholder" onerror="window.carrierRan=true;link.href='${sheetUrl(css)}';">`;
export const lateCss = face(numeric, fontData('woff2', 'true')) + bind('.glyphs', numeric);
export const bindingSamples = {
  carrier: chapter('', carrier(lateCss) + '<p class="glyphs">雲</p>'),
  sibling: chapter(carrier(lateCss)),
  raw: chapter('', '<img class="decrypt_hack" data-css="' + lateCss.replaceAll('"', '&quot;') + '"><p class="glyphs">雲</p>'),
  missing: chapter(sheet(bind('.glyphs', numeric))),
  broken: chapter(style(ttf + bind('.glyphs', 'EncryptedFont') + face('EncryptedFont', 'data:font/ttf;base64,AAAA'))),
  conflict: chapter(style(ttf + woff + bind('.glyphs', 'EncryptedFont'))),
  ordinary: chapter('', '<p style="font-family:&quot;42&quot;">雲</p><img id="decrypt_hack" src="/images/shared.png">'),
  privateUse: chapter('', '<p>\ue001</p>'),
  expression: chapter('', carrier(lateCss).replace("';", "' + window.extra;") + '<p class="glyphs">雲</p>'),
  ...Object.fromEntries(['ttf', 'woff', 'woff2'].map(format =>
    [format, chapter(sheet(face(numeric, fontData(format)) + bind('.offcanvas-wrapper', numeric)))]))
};
