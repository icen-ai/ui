import { inheritFlavor } from '../behaviors/flavor';

/** Keep a local recipe during the move to body. A global recipe can continue
 * to inherit live, and an explicitly styled panel keeps its own selection. */
export function preservePortalFlavor(panel: HTMLElement, anchor?: Element): (() => void) | undefined {
  const localScope = (element?: Element | null) => {
    const scope = element?.closest<HTMLElement>('[data-icen-flavor]');
    return scope && !scope.contains(document.body) ? scope : undefined;
  };
  const source = localScope(panel.parentElement) ? panel : anchor instanceof HTMLElement && localScope(anchor) ? anchor : undefined;
  if (!source || (source !== panel && panel.hasAttribute('data-icen-flavor'))) return;
  // Declarative HTML may contain a name outside the runtime API's vocabulary.
  // Opening a dialog must still work if its author supplied such an attribute.
  let restore: () => void;
  try { restore = inheritFlavor(source, panel); }
  catch (error) { if (error instanceof TypeError) return; throw error; }
  const reduced = source.closest('[data-icen-transparency="reduced"]');
  if (!reduced || reduced.contains(document.body) || panel.hasAttribute('data-icen-transparency')) return restore;
  panel.setAttribute('data-icen-transparency', 'reduced');
  return () => { restore(); panel.removeAttribute('data-icen-transparency'); };
}
