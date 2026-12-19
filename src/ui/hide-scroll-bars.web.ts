// The owner's ask of 18 December: no scroll bars anywhere. In a browser, one style rule hides every
// one of them: the page's, the screens' scrolling area and a text box that scrolls (Firefox, where a
// long summary scrolls inside its box). Scrolling itself still works by touch, wheel, trackpad and keys.
const ID = 'metz-no-scroll-bars';
const RULES = '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}';

/** Adds the rule to the page once; does nothing where there is no page (rendering on the server). */
export function hideScrollBars() {
  if (typeof document === 'undefined' || document.getElementById(ID)) return;
  const style = document.createElement('style');
  style.id = ID;
  style.textContent = RULES;
  document.head.appendChild(style);
}
