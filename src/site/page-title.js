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

  // Native scripts can add or replace the title element after injection.
  new MutationObserver(() => {
    if (document.title !== rendered) render();
  }).observe(document.head, { childList: true, characterData: true, subtree: true });

  return {
    setViewTitle(title) {
      viewTitle = title;
      render();
    },
    setConverter(converter) {
      if (convert === converter && document.title === rendered) return;
      convert = converter;
      render();
    }
  };
}
