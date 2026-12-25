type Child = Node | string;

/** Makes an element: el('button.big', { type: 'button' }, 'Start') */
export function el<K extends keyof HTMLElementTagNameMap>(
  name: K | `${K}.${string}`,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = name.split('.');
  const node = document.createElement(tag) as HTMLElementTagNameMap[K];
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

export function button(label: Child | Child[], onClick: () => void, className = 'choice') {
  const b = el('button', { type: 'button', class: className }, ...[label].flat());
  b.addEventListener('click', onClick);
  return b;
}

export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
