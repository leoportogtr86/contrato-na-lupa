import { locateOffset } from './json-document.js';

export function createEditor(textarea, gutter, highlight) {
  const syncScroll = () => {
    gutter.scrollTop = textarea.scrollTop;
    highlight.scrollTop = textarea.scrollTop;
    highlight.scrollLeft = textarea.scrollLeft;
  };
  textarea.addEventListener('scroll', syncScroll);
  return {
    sync(range = null) {
      const text = textarea.value;
      const lines = text.split('\n').length;
      gutter.textContent = Array.from({ length: lines }, (_, index) => index + 1).join('\n') + '\n';
      highlight.replaceChildren();
      if (range) {
        const mark = document.createElement('mark');
        mark.textContent = text.slice(range.start, range.end);
        highlight.append(text.slice(0, range.start), mark, text.slice(range.end) + '\n');
      } else {
        highlight.textContent = text + '\n';
      }
      syncScroll();
    },
    jump(range) {
      textarea.focus();
      textarea.setSelectionRange(range.start, range.end);
      const { line } = locateOffset(textarea.value, range.start);
      const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight);
      textarea.scrollTop = Math.max(0, (line - 2) * lineHeight);
      syncScroll();
    }
  };
}
