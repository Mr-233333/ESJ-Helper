export const COVER_IMAGE = { id: 'cover-image', href: 'images/cover.jpg', type: 'image/jpeg' };
export const COVER_PAGE = { id: 'cover-page', href: 'cover.xhtml', title: '封面' };

export const CONTENTS = { id: 'contents', href: 'contents.xhtml' };
export const SYNOPSIS = { id: 'synopsis', href: 'synopsis.xhtml' };
export const NAVIGATION = { id: 'navigation', href: 'navigation.xhtml' };

export function tocXhtml(navigation, title, language, { navigationDocument = false } = {}) {
  function list(items) {
    return '<ol>' + items.map(item => {
      const label = escapeXml(item.title);
      const link = item.href || item.url;
      const entry = link ? '<a href="' + escapeXml(link) + '">' + label + '</a>' : label;
      const note = item.url ? (title === '目錄' ? '（僅連結，未下載）' : '（仅链接，未下载）') : '';
      return '<li>' + entry + note + (item.children ? list(item.children) : '') + '</li>';
    }).join('') + '</ol>';
  }
  const entries = navigationDocument ? navigation : navigation.filter(item => item.id !== CONTENTS.id);
  const content = `<h1>${escapeXml(title)}</h1>${list(entries)}`;
  const body = navigationDocument ? `<nav epub:type="toc">${content}</nav>` : content;
  // Apple Books can clip list markers positioned outside the page content.
  const style = navigationDocument ? '' : `
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(language)}">
<head><title>${escapeXml(title)}</title>${style}</head>
<body>${body}</body>
</html>`;
}

export function containerXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;
}

export function chapterXhtml(title, bodyHtml, fontCss = '') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${escapeXml(title)}</title>
<style type="text/css">${fontCss}.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${escapeXml(title)}</h1>
${bodyHtml}
</body>
</html>`;
}

export function coverXhtml(bookTitle) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${COVER_IMAGE.href}" alt="${escapeXml(bookTitle)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`;
}

export function opfXml(uid, book, documents, images, hasCover, ncxOnly = false) {
  const manifest = [
    '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
    ...(ncxOnly ? [] : [`<item id="${NAVIGATION.id}" href="${NAVIGATION.href}" media-type="application/xhtml+xml" properties="nav"/>`]),
    ...documents.map(c => `<item id="${c.id}" href="${c.href}" media-type="application/xhtml+xml"/>`),
    ...images.map(im => `<item id="${im.id}" href="${im.href}" media-type="${im.type}"${im.id === COVER_IMAGE.id ? ' properties="cover-image"' : ''}/>`)
  ].join('\n    ');
  const spine = documents.map(c => `<itemref idref="${c.id}"/>`).join('\n    ');
  const authorMeta = book.author ? `\n    <dc:creator id="creator">${escapeXml(book.author)}</dc:creator>\n    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>` : '';
  const subjectMeta = (book.subjects ?? []).map(subject => `\n    <dc:subject>${escapeXml(subject)}</dc:subject>`).join('');
  const sourceMeta = book.source ? `\n    <dc:source>${escapeXml(book.source)}</dc:source>` : '';
  const descriptionMeta = book.description ? `\n    <dc:description>${escapeXml(book.description)}</dc:description>` : '';
  const coverMeta = hasCover ? `\n    <meta name="cover" content="${COVER_IMAGE.id}"/>` : '';
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${modified}</meta>
    <dc:title>${escapeXml(book.title)}</dc:title>${authorMeta}
    <dc:language>${book.language}</dc:language>${subjectMeta}${sourceMeta}${descriptionMeta}
    <dc:identifier id="uid">${escapeXml(uid)}</dc:identifier>${coverMeta}
  </metadata>
  <manifest>
    ${manifest}
  </manifest>
  <spine toc="ncx">
    ${spine}
  </spine>
</package>`;
}

export function buildEpubNavigation(documents, convert) {
  const navigation = [];
  for (const document of documents) {
    let siblings = navigation;
    for (const section of document.sections || []) {
      let parent = siblings[siblings.length - 1];
      if (parent?.section !== section) {
        const title = convert ? convert(section.title) : section.title;
        // 篇章入口指向导出范围内的首章，不在正文额外插入分页。
        parent = { section, title, href: document.href, children: [] };
        siblings.push(parent);
      }
      // A contents-only note may precede the first downloadable chapter.
      parent.href ??= document.href;
      siblings = parent.children;
    }
    siblings.push(document);
  }
  return navigation;
}

// Apple Books can misindent a return to an intermediate level in preorder.
export function needsNcxOnly(navigation) {
  let previous = 0;
  function visit(nodes, depth) {
    for (const node of nodes) {
      if (depth > 1 && depth < previous) return true;
      previous = depth;
      if (node.children && visit(node.children, depth + 1)) return true;
    }
    return false;
  }
  return visit(navigation, 1);
}

export function ncxXml(uid, bookTitle, navigation) {
  const playOrders = new Map();
  let id = 0;
  let depth = 1;

  function navPoint(item, level) {
    depth = Math.max(depth, level);
    // 指向同一位置的篇章和首章共用 playOrder，但目录节点的 ID 各自独立。
    if (!playOrders.has(item.href)) playOrders.set(item.href, playOrders.size + 1);
    const nodeId = 'nc' + ++id;
    const indent = '  '.repeat(level + 1);
    const children = item.children?.map(child => navPoint(child, level + 1)).join('') || '';
    return `${indent}<navPoint id="${nodeId}" playOrder="${playOrders.get(item.href)}">
${indent}  <navLabel><text>${escapeXml(item.title)}</text></navLabel>
${indent}  <content src="${escapeXml(item.href)}"/>
${children}${indent}</navPoint>\n`;
  }

  const navPoints = navigation.map(item => navPoint(item, 1)).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${escapeXml(uid)}"/>
    <meta name="dtb:depth" content="${depth}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapeXml(bookTitle)}</text></docTitle>
  <navMap>
${navPoints}  </navMap>
</ncx>`;
}

export function escapeXml(s) {
  return stripInvalidXmlCharacters(String(s)).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}

export function stripInvalidXmlCharacters(text) {
  return text.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '');
}
