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

export function createDownloadTips(row, label, readLocale) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canShimmer = CSS.supports('background-clip', 'text') || CSS.supports('-webkit-background-clip', 'text');
  let index;
  let cycles = 0;
  let timeout;
  let showing;

  function render() {
    if (index !== undefined) label.textContent = downloadTips[index][readLocale() === 'zh-Hans' ? 1 : 0] + '…';
  }

  function choose() {
    const next = Math.floor(Math.random() * (downloadTips.length - (index === undefined ? 0 : 1)));
    index = index !== undefined && next >= index ? next + 1 : next;
    render();
  }

  function rotate() {
    if (!showing || document.hidden) return;
    if (!reducedMotion.matches) row.dataset.fading = '';
    timeout = setTimeout(() => {
      choose();
      delete row.dataset.fading;
      if (reducedMotion.matches || !canShimmer) timeout = setTimeout(rotate, 6000);
    }, reducedMotion.matches ? 0 : 180);
  }

  function onIteration(event) {
    if (event.animationName === 'esj-tip-shimmer' && ++cycles % 2 === 0) rotate();
  }

  function syncMotion() {
    clearTimeout(timeout);
    cycles = 0;
    delete row.dataset.fading;
    row.toggleAttribute('data-animating', showing && !document.hidden && !reducedMotion.matches);
    if (showing && !document.hidden && (reducedMotion.matches || !canShimmer)) timeout = setTimeout(rotate, 6000);
  }

  return {
    render,
    start() {
      showing = true;
      choose();
      row.setAttribute('data-showing', '');
      label.addEventListener('animationiteration', onIteration);
      document.addEventListener('visibilitychange', syncMotion);
      reducedMotion.addEventListener('change', syncMotion);
      syncMotion();
    },
    stop() {
      showing = false;
      row.removeAttribute('data-showing');
      label.removeEventListener('animationiteration', onIteration);
      document.removeEventListener('visibilitychange', syncMotion);
      reducedMotion.removeEventListener('change', syncMotion);
      syncMotion();
    }
  };
}
