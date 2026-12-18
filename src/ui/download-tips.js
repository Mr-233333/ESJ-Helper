// Traditional and simplified text follow the interface language.
export const downloadTips = [
  ['少女祈禱中', '少女祈祷中'],
  ['冒險者公會登記中', '冒险者公会登记中'],
  ['魔王城攻略中', '魔王城攻略中'],
  ['正在接受女神的加護', '正在接受女神的加护'],
  ['正在等待轉生特典', '正在等待转生特典'],
  ['正在鑑定傳說級裝備', '正在鉴定传说级装备'],
  ['勇者正在迷路', '勇者正在迷路'],
  ['魔力恢復中', '魔力恢复中'],
  ['正在前往煙花大會', '正在前往烟花大会'],
  ['放學後的秘密約會', '放学后的秘密约会'],
  ['青春戀愛物語載入中', '青春恋爱物语加载中'],
  ['學生會緊急會議中', '学生会紧急会议中'],
  ['正在天台等待告白', '正在天台等待告白'],
  ['文化祭準備中', '文化祭准备中'],
  ['正在觸發青梅竹馬事件', '正在触发青梅竹马事件'],
  ['不小心進入了修羅場', '不小心进入了修罗场'],
  ['貓耳少女午睡中', '猫耳少女午睡中'],
  ['今天也是摸魚的一天', '今天也是摸鱼的一天'],
  ['狐娘正在搖尾巴', '狐娘正在摇尾巴'],
  ['正在補充可愛能量', '正在补充可爱能量'],
  ['大小姐賴床中', '大小姐赖床中'],
  ['魔女的下午茶時間', '魔女的下午茶时间'],
  ['正在捕捉野生史萊姆', '正在捕捉野生史莱姆'],
  ['女僕小姐準備中', '女仆小姐准备中'],
  ['世界線變動中', '世界线变动中'],
  ['好感度計算中', '好感度计算中'],
  ['隱藏劇情解鎖中', '隐藏剧情解锁中'],
  ['下一卷的故事準備中', '下一卷的故事准备中'],
  ['正在回收伏筆', '正在回收伏笔'],
  ['主人公光環充能中', '主人公光环充能中'],
  ['正在尋找正確的故事分支', '正在寻找正确的故事分支'],
  ['似乎觸發了新的支線劇情', '似乎触发了新的支线剧情']
];

// Half the width of the 14px icon plus its 6px gap.
const inset = 10;
const travelEase = 'ease-in-out';

function clearanceTime(distance, duration) {
  // Allow 3.75px of the 6px final gap to remain as travel at the swap.
  const progress = 1 - 3.75 / distance;
  if (progress <= 0) return 0;
  // Invert ease-in-out's y component, then find the corresponding time (x).
  let low = 0;
  let high = 1;
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2;
    if (t * t * (3 - 2 * t) < progress) low = t;
    else high = t;
  }
  const t = high;
  return Math.ceil(duration * (3 * t * (1 - t) * (.42 * (1 - t) + .58 * t) + t ** 3));
}

export function createDownloadTips(row, readLocale) {
  const label = row.querySelector('.esj-tip-text');
  const measure = row.querySelector('.esj-tip-measure');
  const star = row.querySelector('svg');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionReduced = () => reducedMotion.matches || !!row.closest('dialog[data-reduced]');
  const canShimmer = CSS.supports('background-clip', 'text') || CSS.supports('-webkit-background-clip', 'text');
  const effects = new Set();
  let index;
  let cycles = 0;
  let timeout;
  let showing = false;
  let rotation;
  let labelWidth;
  let rowWidth;
  let position;

  function message(choice) {
    return downloadTips[choice][readLocale() === 'zh-Hans' ? 1 : 0] + '…';
  }

  function choose() {
    const next = Math.floor(Math.random() * (downloadTips.length - (index === undefined ? 0 : 1)));
    return index !== undefined && next >= index ? next + 1 : next;
  }

  function placeStar(x) {
    position = x;
    star.style.transform = `translateX(${x}px)`;
  }

  function showMessage(choice) {
    index = choice;
    label.textContent = message(index);
    labelWidth = label.getBoundingClientRect().width;
    return -inset - labelWidth / 2;
  }

  function animate(node, property, from, to, options, commit) {
    const effect = node.animate([{ [property]: from }, { [property]: to }], { ...options, fill: 'forwards' });
    effects.add(effect);
    return effect.finished.then(() => {
      if (!effects.delete(effect)) return;
      commit();
      effect.cancel();
    }, () => {});
  }

  function glide(x, duration) {
    if (position === x) return;
    return animate(star, 'transform', star.style.transform, `translateX(${x}px)`,
      { duration, easing: travelEase }, () => placeStar(x));
  }

  function fade(from, to, duration, delay = 0) {
    return animate(label, 'opacity', from, to, { duration, delay, easing: 'ease-in-out' }, () => {
      label.style.opacity = to;
    });
  }

  function cancelRotation() {
    rotation = undefined;
    for (const effect of effects) effect.cancel();
    effects.clear();
    label.style.opacity = '';
  }

  function scheduleRotation() {
    clearTimeout(timeout);
    if (showing && !document.hidden && (motionReduced() || !canShimmer)) timeout = setTimeout(rotate, 6000);
  }

  async function rotate() {
    if (!showing || document.hidden || rotation) return;
    const next = choose();
    if (motionReduced() || !label.animate) {
      placeStar(showMessage(next));
      scheduleRotation();
      return;
    }
    const turn = rotation = {};
    try {
      measure.textContent = message(next);
      const destination = -inset - measure.getBoundingClientRect().width / 2;
      const delta = destination - position;
      const distance = Math.abs(delta);
      const moving = distance >= 1;
      const leads = moving && delta < 0;
      const duration = Math.min(290, 160 + 3.6 * distance);
      const lead = leads ? glide(destination, duration) : undefined;
      const fadeOut = 420;
      const delay = leads ? Math.max(0, clearanceTime(distance, duration) - fadeOut) : 0;
      await fade(1, 0, fadeOut, delay);
      if (rotation !== turn) return;

      const target = showMessage(next);
      // A layout change during the fade can invalidate the hidden measurement.
      if (Math.abs(target - destination) > .05) {
        render();
        return;
      }
      if (!moving && distance) placeStar(target);
      if (leads && label.getBoundingClientRect().left - star.getBoundingClientRect().right < 2) {
        await lead;
        if (rotation !== turn) return;
      }
      await Promise.all([fade(0, 1, fadeOut), leads ? lead : moving && glide(target, duration)]);
    } finally {
      if (rotation === turn) {
        cancelRotation();
        scheduleRotation();
      }
    }
  }

  function onIteration(event) {
    if (event.animationName === 'esj-tip-shimmer' && ++cycles % 2 === 0) void rotate();
  }

  function render() {
    if (!showing) return;
    cancelRotation();
    rowWidth = row.getBoundingClientRect().width;
    placeStar(showMessage(index));
    scheduleRotation();
  }

  const observer = new ResizeObserver(entries => {
    if (showing && entries.some(({ target, contentRect }) =>
      Math.abs(contentRect.width - (target === row ? rowWidth : labelWidth)) > .01)) render();
  });

  function syncMotion() {
    cycles = 0;
    row.toggleAttribute('data-animating', showing && !document.hidden && !motionReduced());
    if (showing && !document.hidden) render();
    else {
      cancelRotation();
      clearTimeout(timeout);
    }
  }

  return {
    render,
    start() {
      showing = true;
      index = choose();
      row.setAttribute('data-showing', '');
      label.addEventListener('animationiteration', onIteration);
      document.addEventListener('visibilitychange', syncMotion);
      reducedMotion.addEventListener('change', syncMotion);
      observer.observe(row);
      observer.observe(label);
      syncMotion();
    },
    stop() {
      showing = false;
      row.removeAttribute('data-showing');
      label.removeEventListener('animationiteration', onIteration);
      document.removeEventListener('visibilitychange', syncMotion);
      reducedMotion.removeEventListener('change', syncMotion);
      observer.disconnect();
      syncMotion();
    }
  };
}
