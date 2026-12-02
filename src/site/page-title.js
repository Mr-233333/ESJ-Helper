export function createPageTitle() {
  let original = document.title;
  let rendered = original;
  let viewTitle;
  let convert;

  function render() {
    if (document.title !== rendered) original = document.title;
    let title = viewTitle ?? original;
    try {
      if (viewTitle === undefined && convert) title = convert(original);
    } catch { /* 保留網站原有的標題。 */ }
    rendered = title;
    if (document.title !== rendered) document.title = rendered;
  }

  const element = document.querySelector('title');
  if (element) new MutationObserver(render).observe(element, { childList: true, characterData: true, subtree: true });

  return {
    setViewTitle(title) {
      viewTitle = title;
      render();
    },
    setConverter(converter) {
      convert = converter;
      render();
    }
  };
}
