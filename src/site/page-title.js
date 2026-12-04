export function createPageTitle() {
  let original = document.title;
  let rendered = original;
  let viewTitle;
  let convert;
  let convertedSource;
  let convertedTitle;

  function render() {
    if (document.title !== rendered) original = document.title;
    if (viewTitle === undefined && convert && convertedSource !== original) {
      convertedSource = original;
      convertedTitle = original;
      try { convertedTitle = convert(original); } catch { /* 保留網站原有的標題。 */ }
    }
    rendered = viewTitle ?? (convert ? convertedTitle : original);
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
      if (convert === converter) {
        if (document.title !== rendered) render();
        return;
      }
      convert = converter;
      convertedSource = undefined;
      render();
    }
  };
}
