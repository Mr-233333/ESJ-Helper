const mappedFontName = 'EncryptedFont';
export const mappedTextSelector = `.my-encrypted-content, [style*="${mappedFontName}" i]`;

export function hasMappedChapter(chapter) {
  if (!chapter) return false;
  if (chapter.closest(mappedTextSelector) || chapter.querySelector(mappedTextSelector)) return true;
  // Detached HTML does not register its font faces with the live document.
  const owner = chapter.ownerDocument;
  if (owner === document && Array.from(document.fonts ?? []).some(face =>
    face.family.replace(/['"]/g, '').toLowerCase() === 'encryptedfont')) return true;
  return Array.from(owner.querySelectorAll('style')).some(style => /font-family\s*:\s*['"]?EncryptedFont\b/i.test(style.textContent));
}
