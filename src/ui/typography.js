// The site's regular UI font stack, including its platform CJK fallbacks.
export const uiFontFamily = '"Maven Pro", Helvetica, Arial, sans-serif';

export function mountUiTypography() {
  const id = 'esj-helper-ui-typography';
  if (document.getElementById(id)) return false;
  const style = document.createElement('style');
  // The DOM marker is shared by userscripts running in different JavaScript worlds.
  style.id = id;
  style.textContent = `
    #esj-helper-settings-page,
    #esj-helper-settings-page :where(:not(i, svg, svg *, [class*="icon-"], [class*="pe-7s-"], [class*="socicon-"], [data-icon])),
    .esj-helper-settings-link,
    .esj-helper-settings-link > span,
    .esj-footer-settings-link,
    #esj-helper-settings,
    .customizer .customizer-body .esj-customizer-reading-hint,
    #esj-download-panel,
    #esj-download-trigger,
    #esj-download-trigger > span {
      font-family: ${uiFontFamily} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `;
  document.head.append(style);
  return true;
}
