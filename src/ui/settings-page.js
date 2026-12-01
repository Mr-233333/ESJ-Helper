import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';

const settingsHash = '#esj-helper-settings-view';
const settingsPageId = 'esj-helper-settings-page';
const settingsOpen = 'esj-helper-settings-open';

function closeMobileMenu() {
  document.querySelector('body.offcanvas-open > .site-backdrop')?.click();
}

function addSettingsEntry(menu, mobile) {
  if (!menu) return null;
  const announcement = [...menu.children].find(item => {
    const link = item.querySelector(':scope > a, :scope > span > a');
    return link?.textContent.trim() === '站方公告';
  });
  if (!announcement) return null;

  const activeItems = menu.querySelectorAll(':scope > li.active');
  const item = document.createElement('li');
  const link = document.createElement('a');
  const span = document.createElement('span');
  link.href = new URL(settingsHash, location.href).href;
  link.className = 'esj-helper-settings-link';
  if (mobile) {
    span.append(link);
    item.append(span);
    link.addEventListener('click', closeMobileMenu);
  } else {
    link.append(span);
    item.append(link);
  }
  announcement.after(item);
  return { item, link, label: mobile ? link : span, activeItems };
}

export function mountSettingsPage() {
  const content = document.querySelector('body > .offcanvas-wrapper');
  if (!content || document.getElementById(settingsPageId)) return;

  const entries = [
    addSettingsEntry(document.querySelector('#mobile-menu .offcanvas-menu > ul.menu'), true),
    addSettingsEntry(document.querySelector('.navbar .site-menu > ul'), false),
  ].filter(Boolean);

  const page = document.createElement('main');
  page.id = settingsPageId;
  page.hidden = true;
  page.innerHTML = `
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <section class="container padding-bottom-3x" aria-labelledby="esj-helper-advanced-title">
      <div class="card">
        <div class="card-header"><h2 id="esj-helper-advanced-title" class="h6"></h2></div>
        <div class="card-body"><p class="mb-0"></p></div>
      </div>
    </section>`;
  page.setAttribute('aria-labelledby', 'esj-helper-settings-title');
  content.append(page);

  const css = document.createElement('style');
  css.textContent = `
    body.${settingsOpen} > .offcanvas-wrapper > :not(#${settingsPageId}),
    body.${settingsOpen} > .navbar > .customizer,
    body.${settingsOpen} > .navbar > .customizer-backdrop,
    body.${settingsOpen} > .scroll-to-top-btn,
    body.${settingsOpen} > .scroll-to-end-btn,
    #${settingsPageId}[hidden] { display: none !important; }

    #${settingsPageId} .page-title { margin-bottom: 32px; }
    #${settingsPageId} .card-body { padding-inline: 1.25rem; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `;
  document.head.append(css);

  const heading = page.querySelector('h1');
  const advanced = page.querySelector('h2');
  const empty = page.querySelector('p');
  let previousTitle;

  observeInterfaceLanguage(() => {
    const language = readInterfaceLanguage();
    const simplified = language === 'zh-Hans';
    page.lang = language;
    heading.textContent = simplified ? 'ESJ Helper 设置' : 'ESJ Helper 設定';
    advanced.textContent = simplified ? '高级设置' : '進階設定';
    empty.textContent = simplified ? '暂无可配置的选项。' : '暫無可設定的選項。';
    for (const { link, label } of entries) {
      link.lang = language;
      label.textContent = heading.textContent;
    }
    if (!page.hidden) document.title = heading.textContent + ' - ESJ Zone';
  });

  function showRoute() {
    const showSettings = location.hash === settingsHash;
    if (showSettings === !page.hidden) return;

    document.body.classList.toggle(settingsOpen, showSettings);
    page.hidden = !showSettings;
    for (const { item, link, activeItems } of entries) {
      item.classList.toggle('active', showSettings);
      for (const activeItem of activeItems) activeItem.classList.toggle('active', !showSettings);
      if (showSettings) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (showSettings) {
      previousTitle = document.title;
      document.title = heading.textContent + ' - ESJ Zone';
      closeMobileMenu();
      window.scrollTo(0, 0);
      heading.focus({ preventScroll: true });
    } else {
      document.title = previousTitle;
    }
  }

  const homeLinks = document.querySelectorAll(`
    #mobile-menu .offcanvas-menu a[href="/"],
    .navbar .site-menu a[href="/"],
    .navbar a.site-logo[href="/"]
  `);
  for (const link of homeLinks) {
    link.addEventListener('click', event => {
      if (page.hidden || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== '_self') return;

      const currentPage = new URL(location.href);
      currentPage.hash = '';
      if (link.href !== currentPage.href) return;

      event.preventDefault();
      history.pushState(history.state, '', link.href);
      showRoute();
      closeMobileMenu();
    });
  }

  window.addEventListener('hashchange', showRoute);
  window.addEventListener('pageshow', showRoute);
  showRoute();
}
