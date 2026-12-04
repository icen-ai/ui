import { FLAVOR_PRESETS, type FlavorSelection, type FlavorState } from '../../../src/behaviors/flavor';

export function studioHref(selection?: FlavorSelection): string {
  const params = new URLSearchParams();
  if (selection) {
    params.set('flavor', selection.flavor);
    if (selection.finish) params.set('finish', selection.finish);
    if (selection.strength !== undefined) params.set('strength', String(selection.strength));
  }
  return `/customize/${params.size ? '?' + params : ''}#flavor-workbench`;
}

/** A deep link describes a local preview. Only the studio's Apply button saves it. */
export function linkedRecipe(search: string): FlavorState | undefined {
  const params = new URLSearchParams(search);
  const preset = FLAVOR_PRESETS.find(p => p.flavor === params.get('flavor'));
  if (!preset) return;
  const raw = params.get('strength')?.trim();
  const dose = raw ? Number(raw) : NaN;
  const strength = Number.isFinite(dose) && dose >= 0 && dose <= 1 ? dose : preset.strength;
  const finish = FLAVOR_PRESETS.find(p => p.flavor !== 'none' && p.flavor === params.get('finish'));
  return { flavor: preset.flavor, strength, ...(finish && { finish: finish.flavor }) };
}
