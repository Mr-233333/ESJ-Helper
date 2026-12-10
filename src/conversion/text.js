function alignConvertedText(before, after) {
  const anchors = [[0, 0]];
  let start = 0;
  let endBefore = before.length, endAfter = after.length;
  while (start < endBefore && start < endAfter && before[start] === after[start]) start++;
  if (start) anchors.push([start, start]);
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore--;
    endAfter--;
  }

  // 只在词组扩缩且改动范围较小时寻找内部对齐点，避免长段落出现平方级开销。
  const width = endAfter - start + 1, height = endBefore - start + 1;
  if (width > 1 && height > 1 && width * height <= 32768) {
    const common = new Uint16Array(width * height);
    for (let row = height - 2; row >= 0; row--) {
      for (let column = width - 2; column >= 0; column--) {
        const cell = row * width + column;
        common[cell] = before[start + row] === after[start + column]
          ? common[cell + width + 1] + 1
          : Math.max(common[cell + 1], common[cell + width]);
      }
    }
    for (let row = 0, column = 0; row < height - 1 && column < width - 1;) {
      const cell = row * width + column;
      if (before[start + row] === after[start + column]) {
        anchors.push([start + ++row, start + ++column]);
      } else if (common[cell + 1] > common[cell + width]) {
        column++;
      } else {
        row++;
      }
    }
  }
  anchors.push([endBefore, endAfter], [before.length, after.length]);
  return anchors;
}

export function convertTextRun(text, convert) {
  if (text.length === 1) return [convert(text[0])];
  const parts = text.map(value => Array.from(convert(value)));
  const before = parts.flat();
  const after = Array.from(convert(text.join('')));
  const anchors = before.length === after.length ? [[0, 0], [before.length, after.length]] : alignConvertedText(before, after);
  let inputOffset = 0, outputOffset = 0, anchor = 0;
  return parts.map((part, index) => {
    inputOffset += part.length;
    while (anchor + 1 < anchors.length - 1 && inputOffset >= anchors[anchor + 1][0]) anchor++;
    const [left, leftOut] = anchors[anchor];
    const [right, rightOut] = anchors[anchor + 1];
    const boundary = index === text.length - 1 || right === left
      ? rightOut
      : leftOut + Math.round((inputOffset - left) * (rightOut - leftOut) / (right - left));
    const converted = after.slice(outputOffset, boundary).join('');
    outputOffset = boundary;
    return converted;
  });
}

const japaneseKana = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;

export function chapterTextRuns(element, extraExcluded) {
  const inline = 'a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr';
  const baseExcluded = 'code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]';
  const excluded = extraExcluded ? `${baseExcluded},${extraExcluded}` : baseExcluded;
  const runs = [];
  let nodes = [];
  function skipsConversion(node) {
    // 含假名的整段读音保留原文，避免误转换其中的日文汉字。
    return node.matches(excluded) || (node.localName === 'rt' && japaneseKana.test(node.textContent));
  }
  function flush() {
    if (nodes.length) runs.push(nodes);
    nodes = [];
  }
  function visit(container) {
    for (const node of container.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        nodes.push(node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (skipsConversion(node)) {
          flush();
        } else if (node.matches(inline)) {
          visit(node);
        } else {
          flush();
          visit(node);
          flush();
        }
      }
    }
  }
  if (!skipsConversion(element)) visit(element);
  flush();
  return runs;
}

export function convertChapterText(element, convert) {
  for (const nodes of chapterTextRuns(element)) {
    const values = convertTextRun(nodes.map(node => node.data), convert);
    nodes.forEach((node, index) => { node.data = values[index]; });
  }
}
