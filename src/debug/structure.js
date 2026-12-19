// Inspect a bounded prefix only. No node, source string or computed page
// style crosses the probe boundary. A cut-off prefix cannot prove absence.
function prefix(root) {
  const counts = { empty: 0, br: 0, spaces: 0, attributes: 0, hr: 0, separator: 0, border: 0, spacing: 0 };
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const paragraphs = [];
  let end = 'end', nodes = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (nodes >= 16) { end = 'limit'; break; }
    nodes++;
    if (node.nodeType === Node.TEXT_NODE) {
      const sample = node.data.slice(0, 256);
      if (/[^\s\u200b]/u.test(sample)) { end = 'text'; break; }
      if (/[\u00a0\u200b\u3000\ufeff]/u.test(sample)) counts.spaces++;
      if (node.length > 256) { end = 'limit'; break; }
      continue;
    }
    if (node.hasAttributes()) counts.attributes++;
    if (node.localName === 'p') paragraphs.push(node);
    if (node.localName === 'br') counts.br++;
    if (node.localName === 'hr') counts.hr++;
    if (node.getAttribute('role') === 'separator') counts.separator++;
    const css = node.style;
    for (let i = 0; i < css?.length; i++) {
      if (/^border(-|$)/.test(css[i])) { counts.border++; break; }
    }
    for (let i = 0; i < css?.length; i++) {
      if (/^(margin|padding|line-height|height|min-height)(-|$)/.test(css[i])) { counts.spacing++; break; }
    }
    if (node.matches('img,svg,video,table,iframe')) { end = 'media'; break; }
  }
  counts.empty = paragraphs.filter(p => end === 'end' || !p.contains(walker.currentNode)).length;
  return { nodes, end, ...counts };
}

export function structureProbe() {
  const data = {};
  return (stage, node, stop, blocked) => {
    data[stage] = prefix(node);
    if (stage === 'clean') data.stop = stop;
    if (blocked) {
      const names = ['class','style','id'];
      data.blockedAttributes = names.filter(name => blocked.hasAttribute(name));
      if (blocked.attributes.length > data.blockedAttributes.length) data.blockedAttributes.push('other');
    }
    if (stage !== 'xhtml') return;
    const { source, clean, xhtml } = data;
    if (!source || !clean) return;
    data.origin = {};
    for (const key of ['empty','br','spaces','attributes','hr','separator','border','spacing']) {
      data.origin[key] = [source, clean, xhtml].some(s => s.end === 'limit') ? 'unknown' :
        xhtml[key] > clean[key] ? 'packed' : clean[key] > source[key] ? 'cleaned' :
        xhtml[key] ? 'retained' : source[key] ? 'source' : 'none';
    }
    return data;
  };
}
