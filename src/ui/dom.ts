type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined | EventListener>;

/**
 * Tiny element builder: h('button', { class: 'm-btn', onclick: go }, 'Play').
 * Text children become text nodes, so player-typed names can never inject HTML.
 * `html` sets innerHTML and is only for the fixed SVG icons in icons.ts.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on') && typeof value === 'function') {
      el.addEventListener(name.slice(2), value);
    } else if (name === 'html') {
      el.innerHTML = String(value);
    } else if (name === 'class') {
      el.className = String(value);
    } else if (value === true) {
      el.setAttribute(name, '');
    } else {
      el.setAttribute(name, String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

/** An inline SVG icon wrapped in a span. */
export function iconEl(svg: string, size = 22): HTMLSpanElement {
  const span = h('span', { html: svg, 'aria-hidden': 'true' });
  span.style.display = 'inline-grid';
  const el = span.firstElementChild as SVGElement | null;
  if (el) {
    el.setAttribute('width', String(size));
    el.setAttribute('height', String(size));
  }
  return span;
}
