export const menu = [
  {
    id: 'mist',
    name: ['晨雾', 'Morning Mist'],
    origin: 'Guji · Ethiopia',
    category: 'floral',
    notes: ['白桃、茉莉与蜂蜜', 'White peach, jasmine, honey'],
    price: 58,
    profile: [8, 9, 5],
    roast: ['浅烘', 'Light roast'],
  },
  {
    id: 'dusk',
    name: ['赤霞', 'Evening Glow'],
    origin: 'Huila · Colombia',
    category: 'fruit',
    notes: ['红李、黑莓与可可', 'Red plum, blackberry, cocoa'],
    price: 52,
    profile: [7, 8, 7],
    roast: ['中浅烘', 'Medium-light'],
  },
  {
    id: 'forest',
    name: ['林野', 'Forest Notes'],
    origin: 'Cerrado · Brazil',
    category: 'nut',
    notes: ['烤榛果、焦糖与牛奶巧克力', 'Roasted hazelnut, caramel, milk chocolate'],
    price: 48,
    profile: [3, 6, 9],
    roast: ['中烘', 'Medium roast'],
  },
];
export const unitPrice = (bean, size) => bean.price + (size === 12 ? 8 : 0);
export const findBean = (id) => menu.find((b) => b.id === id);
export const lineKey = (id, size, temp) => [id, size, temp].join('/');
export function mergeLines(existing, additions) {
  const next = existing.map((l) => ({ ...l }));
  for (const item of additions) {
    const found = next.find((l) => l.key === item.key);
    if (found) found.qty = Math.min(99, found.qty + item.qty);
    else next.push({ ...item, qty: Math.min(99, item.qty) });
  }
  return next;
}
