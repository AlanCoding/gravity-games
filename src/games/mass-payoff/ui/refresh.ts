// Background refreshes must leave existing controls connected: replacing them
// with innerHTML makes the browser briefly drop :hover on every clock update.
export function refreshMarkup(root: HTMLElement, markup: string): void {
  const template = document.createElement('template');
  template.innerHTML = markup;
  refreshChildren(root, template.content);
}

function identity(node: Node): string {
  if (!(node instanceof Element)) return node.nodeName;
  const keys = [...node.attributes]
    .filter(a => a.name === 'id' || a.name === 'class' || a.name.startsWith('data-') ||
      (node.localName === 'option' && a.name === 'value'))
    .map(a => [a.name, a.value])
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([node.namespaceURI, node.localName, keys]);
}

function refreshChildren(current: Node, next: Node): void {
  const remaining = [...current.childNodes];
  let cursor = current.firstChild;
  for (const child of [...next.childNodes]) {
    const key = identity(child);
    const index = remaining.findIndex(existing => identity(existing) === key);
    if (index < 0) {
      current.insertBefore(child, cursor);
      continue;
    }
    const [existing] = remaining.splice(index, 1);
    // Avoid even re-inserting unchanged controls; that can also disturb focus.
    if (existing !== cursor) current.insertBefore(existing, cursor);
    refreshNode(existing, child);
    cursor = existing.nextSibling;
  }
  for (const obsolete of remaining) current.removeChild(obsolete);
}

function refreshNode(current: Node, next: Node): void {
  if (current.isEqualNode(next)) return;
  if (!(current instanceof Element) || !(next instanceof Element)) {
    current.nodeValue = next.nodeValue;
    return;
  }
  // Expanded/collapsed details are the player's state, not simulation state.
  const playerAttribute = (name: string) => current.localName === 'details' && name === 'open';
  for (const attribute of [...current.attributes]) {
    if (!playerAttribute(attribute.name) && !next.hasAttribute(attribute.name)) {
      current.removeAttribute(attribute.name);
    }
  }
  for (const attribute of [...next.attributes]) {
    if (!playerAttribute(attribute.name) && current.getAttribute(attribute.name) !== attribute.value) {
      current.setAttribute(attribute.name, attribute.value);
    }
  }
  refreshChildren(current, next);
}
