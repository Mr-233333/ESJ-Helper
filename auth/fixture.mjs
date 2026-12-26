import { readFile } from 'node:fs/promises';
import { shapes } from '../tests/offline/fixtures/shapes.mjs';
import { hash } from './identity.mjs';
import { plan, pathFor } from './plan.mjs';

// No input state, URLs or chapter files. Use only the CC0 detector fixtures.
export async function synthetic(file) {
  const script = await readFile(file, 'utf8');
  const chapters = {};
  const selections = [];
  const template = (await readFile('tests/offline/fixtures/decrypt-hack.html.txt', 'utf8'))
    .replace('__SYNTHETIC_WOFF_BASE64__', shapes.woff);
  for (const sample of plan('beta').exports) {
    const entries = sample.ids.map((id, i) => {
      const href = pathFor(sample.book, id);
      chapters[href] = sample.checks[i].text === 'mapped' ? (id === '527872' ?
        template.replace('var style', "alert('解密中...'); var style").replace('this.parentNode.removeChild', "alert('解密成功！'); this.parentNode.removeChild") : template)
        : '<div class="forum-content"><p>雲圖測試軟體與滑鼠完整合成正文，第二行與標題對照。</p></div>';
      const heading = sample.book === '1796840387' ? '章節標題' + i : '';
      if (heading) chapters[href] = '<h2>' + heading + '</h2><div class="entry-navigation"></div>' + chapters[href];
      return { href, heading, title: heading ? '1' : '章節標題' + i, path: [{ index: 0, label: '第一卷' }], subsection: sample.checks[i].groups[1] };
    });
    selections.push({ ...sample, title: '離線測試', entries });
  }
  return { script, digest: hash(script), chapters, selections };
}
