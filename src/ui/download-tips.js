// Traditional and simplified text follow the interface language.
export const downloadTips = [
  ['少女祈禱中', '少女祈祷中'],
  ['正在收集魔石', '正在收集魔石'],
  ['正在前往煙花大會', '正在前往烟花大会'],
  ['正在給貓耳少女餵點心', '正在给猫耳少女喂点心'],
  ['正在與精靈締結契約', '正在与精灵缔结契约'],
  ['正在等待櫻花盛開', '正在等待樱花盛开'],
  ['正在尋找失落的魔法書', '正在寻找失落的魔法书'],
  ['正在趕上最後一班電車', '正在赶上最后一班电车'],
  ['正在魔法學院辦理入學手續', '正在魔法学院办理入学手续'],
  ['正在櫻花樹下等待約定之人', '正在樱花树下等待约定之人'],
  ['正在準備異世界的旅行便當', '正在准备异世界的旅行便当'],
  ['正在等候學生會長的回覆', '正在等候学生会长的回复'],
  ['正在替幼龍暖一杯牛奶', '正在替幼龙暖一杯牛奶'],
  ['正在把地圖摺成口袋大小', '正在把地图折成口袋大小'],
  ['正在借一把能飛的掃帚', '正在借一把能飞的扫帚'],
  ['正在旅店櫃檯交還鑰匙', '正在旅店柜台交还钥匙'],
  ['正在調配月光藥水', '正在调配月光药水'],
  ['正在尋找藏在書架後的門', '正在寻找藏在书架后的门'],
  ['正在跟隨小狐狸穿過森林', '正在跟随小狐狸穿过森林'],
  ['正在為遠行準備乾糧', '正在为远行准备干粮'],
  ['正在抄寫咒文的最後一行', '正在抄写咒文的最后一行'],
  ['正在公會佈告欄挑選委託', '正在公会公告栏挑选委托'],
  ['正在等傳送陣亮起', '正在等传送阵亮起'],
  ['正在給夜巡隊留一盞燈', '正在给夜巡队留一盏灯'],
  ['正在聽吟遊詩人唱下一段', '正在听吟游诗人唱下一段'],
  ['正在校門口等雨停', '正在校门口等雨停'],
  ['正在替同桌留一個座位', '正在替同桌留一个座位'],
  ['正在把情書夾進筆記本', '正在把情书夹进笔记本'],
  ['正在練習舞會的第一支舞', '正在练习舞会的第一支舞'],
  ['正在等圖書館的鐘響', '正在等图书馆的钟响'],
  ['正在為貓咪找一塊陽光', '正在为猫咪找一块阳光'],
  ['正在把熱茶端到窗邊', '正在把热茶端到窗边'],
  ['正在和青梅竹馬分布丁', '正在和青梅竹马分布丁'],
  ['正在社團教室整理漫畫', '正在社团教室整理漫画'],
  ['正在等文化祭的幕布升起', '正在等文化祭的幕布升起'],
  ['正在給旅行夥伴寫明信片', '正在给旅行伙伴写明信片'],
  ['正在為精靈烤蜂蜜餅乾', '正在为精灵烤蜂蜜饼干'],
  ['正在解開寶箱的最後一道謎題', '正在解开宝箱的最后一道谜题'],
  ['正在屋頂辨認今晚的星座', '正在屋顶辨认今晚的星座'],
  ['正在為小幽靈縫斗篷', '正在为小幽灵缝斗篷'],
  ['正在把彩帶繫上禮物盒', '正在把彩带系上礼物盒'],
  ['正在排隊購買限定甜麵包', '正在排队购买限定甜面包'],
  ['正在等魔法麵包出爐', '正在等魔法面包出炉'],
  ['正在跟史萊姆分一把傘', '正在跟史莱姆分一把伞'],
  ['正在鐘樓下等旅伴會合', '正在钟楼下等旅伴会合'],
  ['正在替圖書館長追回飛走的書', '正在替图书馆长追回飞走的书'],
  ['正在海邊撿發光的貝殼', '正在海边捡发光的贝壳'],
  ['正在把秘密寫進交換日記', '正在把秘密写进交换日记'],
  ['正在替木劍換一條新緞帶', '正在替木剑换一条新缎带'],
  ['正在等故事翻到下一頁', '正在等故事翻到下一页']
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
