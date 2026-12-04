export const groups = {
  espresso: ['意式咖啡', 'Espresso'],
  refresher: ['果萃生咖', 'Refreshers'],
  cold: ['冷萃咖啡', 'Cold brew'],
  blended: ['星冰乐', 'Frappuccino'],
  tea: ['茶与茶拿铁', 'Tea'],
  food: ['烘焙轻食', 'Bakery'],
  origin: ['单品手冲', 'Pour-over'],
  cups: ['杯具', 'Drinkware'],
  beans: ['咖啡豆', 'Whole bean'],
  gifts: ['礼卡券包', 'Cards & vouchers'],
};
export const drinkGroups = ['espresso', 'cold', 'blended', 'tea', 'refresher', 'food', 'origin'];
export const shopGroups = ['cups', 'beans', 'gifts'];
// Drink prices are specified per size. A one-price item has no size selector.
function item(id, group, name, en, note, description, prices, image = id, style = group) {
  return {
    id,
    group,
    name: [name, en],
    notes: [note, description],
    prices,
    image,
    style,
    channel: group === 'gifts' ? 'digital' : shopGroups.includes(group) ? 'parcel' : 'cafe',
  };
}
export const products = [
  item(
    'flat',
    'espresso',
    '馥芮白',
    'Flat white',
    '精萃浓缩 · 细腻微奶泡',
    'Ristretto with silky microfoam',
    [35, 38, 41],
  ),
  item(
    'latte',
    'espresso',
    '拿铁',
    'Caffè latte',
    '浓缩咖啡 · 蒸煮牛奶',
    'Espresso and steamed milk',
    [30, 33, 36],
  ),
  item(
    'americano',
    'espresso',
    '美式咖啡',
    'Caffè Americano',
    '浓缩咖啡 · 清爽回甘',
    'Espresso and water',
    [27, 30, 33],
  ),
  item(
    'macchiato',
    'espresso',
    '焦糖玛奇朵',
    'Caramel macchiato',
    '香草牛奶 · 焦糖格纹',
    'Vanilla milk and caramel drizzle',
    [32, 35, 38],
  ),
  item(
    'cappuccino',
    'espresso',
    '卡布奇诺',
    'Cappuccino',
    '浓缩咖啡 · 厚奶泡',
    'Espresso under a cloud of foam',
    [30, 33, 36],
  ),
  item('mocha', 'espresso', '摩卡', 'Caffè mocha', '可可 · 浓缩咖啡', 'Chocolate and espresso', [33, 36, 39]),
  item(
    'coldbrew',
    'cold',
    '冷萃冰咖啡',
    'Cold brew',
    '慢速冷萃 · 清透醇香',
    'Slow-steeped and served over ice',
    [34, 37, 40],
  ),
  item(
    'matcha',
    'blended',
    '抹茶星冰乐',
    'Matcha Frappuccino',
    '抹茶 · 牛奶 · 奶油',
    'Matcha, milk and whipped cream',
    [29, 32, 35],
  ),
  item(
    'blacktea',
    'tea',
    '红茶拿铁',
    'Black tea latte',
    '红茶 · 蒸煮牛奶',
    'Black tea and steamed milk',
    [26, 29, 32],
  ),
  item(
    'berry',
    'tea',
    '冰摇红莓黑加仑茶',
    'Berry blackcurrant tea',
    '红莓 · 黑加仑 · 冰摇',
    'Shaken berry and blackcurrant tea',
    [23, 26, 29],
    'berry',
    'icedTea',
  ),
  item(
    'peach',
    'tea',
    '冰摇桃桃乌龙茶',
    'Peach oolong tea',
    '白桃 · 乌龙 · 冰摇',
    'Shaken peach and oolong tea',
    [29, 32, 35],
    'peach',
    'icedTea',
  ),
  item(
    'vanilla',
    'espresso',
    '香草风味拿铁',
    'Vanilla latte',
    '香草糖浆 · 浓缩咖啡',
    'Espresso with vanilla syrup',
    [33, 36, 39],
    'latte',
  ),
  item(
    'hazelnut',
    'espresso',
    '榛果风味拿铁',
    'Hazelnut latte',
    '榛果风味 · 绵密奶泡',
    'Hazelnut syrup and milk foam',
    [33, 36, 39],
    'cappuccino',
  ),
  item(
    'yuanyang',
    'espresso',
    '红茶咖啡拿铁鸳鸯',
    'Black tea caffè latte',
    '红茶与咖啡 · 双重香气',
    'Black tea and espresso together',
    [36, 39, 42],
    'blacktea',
  ),
  item(
    'intenso',
    'espresso',
    '浓小杯拿铁',
    'Intenso latte',
    '259 mL · 小杯热饮',
    'A short, hot 259 mL latte',
    [29],
    'flat',
    'short',
  ),
  item(
    'coconut',
    'espresso',
    '椰香浓小杯拿铁',
    'Coconut intenso latte',
    '259 mL · 椰香热饮',
    'A short, hot coconut latte',
    [29],
    'coconut',
    'short',
  ),
  item(
    'almondvanilla',
    'espresso',
    '大溪地香草风情巴旦木拿铁',
    'Tahitian vanilla almond latte',
    '杏仁奶 · 香草风味',
    'Almond milk and vanilla',
    [33, 36, 39],
    'oat',
  ),
  item(
    'berrylatte',
    'espresso',
    '莓莓风味拿铁',
    'Berry latte',
    '莓果风味 · 浓缩咖啡',
    'Berry syrup and espresso',
    [33, 36, 39],
  ),
  item(
    'berryamericano',
    'espresso',
    '莓莓风味美式',
    'Berry Americano',
    '莓果风味 · 黑咖啡',
    'Black coffee with berry flavour',
    [30, 33, 36],
    'americano',
  ),
  item(
    'strong',
    'espresso',
    '浓郁咖啡拿铁',
    'Extra shot latte',
    '加浓咖啡 · 蒸奶',
    'Extra espresso with steamed milk',
    [34, 37, 40],
    'flat',
  ),
  item(
    'oat',
    'espresso',
    '燕麦拿铁',
    'Oat latte',
    '燕麦饮 · 浓缩咖啡',
    'Espresso with oat milk',
    [30, 33, 36],
  ),
  item(
    'almond',
    'espresso',
    '巴旦木拿铁',
    'Almond latte',
    '巴旦木饮 · 浓缩咖啡',
    'Espresso with almond milk',
    [30, 33, 36],
    'oat',
  ),
  item(
    'pink',
    'refresher',
    '粉粉生咖',
    'Pink Drink',
    '轻咖啡因 · 冰饮',
    'Iced, lightly caffeinated fruit drink',
    [34, 37, 40],
  ),
  item(
    'lemonade',
    'refresher',
    '粉莓柠力生咖',
    'Strawberry acai lemonade',
    '莓果柠檬 · 轻咖啡因',
    'Berry lemonade with a little caffeine',
    [34, 37, 40],
  ),
  item(
    'mango',
    'blended',
    '芒果西番莲果茶星冰乐',
    'Mango passionfruit blend',
    '热带果茶 · 冰沙',
    'Tropical fruit tea blended with ice',
    [26, 29, 32],
  ),
  item(
    'vanillablend',
    'blended',
    '香草风味星冰乐',
    'Vanilla cream blend',
    '香草风味 · 奶油',
    'Vanilla cream blended with ice',
    [26, 29, 32],
  ),
  item(
    'mochablend',
    'blended',
    '摩卡星冰乐',
    'Mocha blend',
    '咖啡 · 摩卡酱',
    'Coffee with mocha sauce',
    [30, 33, 36],
  ),
  item(
    'javachip',
    'blended',
    '摩卡可可碎片星冰乐',
    'Mocha chip blend',
    '摩卡酱 · 可可碎片',
    'Mocha and cocoa chips',
    [33, 36, 39],
  ),
  item(
    'peachjelly',
    'blended',
    '桃桃果冻星冰乐',
    'Peach jelly blend',
    '白桃 · 果冻',
    'White peach and jelly',
    [32, 35, 38],
  ),
  item(
    'matchachip',
    'blended',
    '抹茶可可碎片星冰乐',
    'Matcha chip blend',
    '抹茶 · 可可碎片',
    'Matcha with cocoa chips',
    [32, 35, 38],
  ),
  item(
    'chocoblend',
    'blended',
    '巧克力风味星冰乐',
    'Chocolate cream blend',
    '巧克力 · 奶油',
    'Chocolate and cream',
    [29, 32, 35],
  ),
  item(
    'caramelblend',
    'blended',
    '焦糖咖啡星冰乐',
    'Caramel coffee blend',
    '焦糖 · 咖啡',
    'Coffee and caramel',
    [30, 33, 36],
  ),
  item(
    'espressoblend',
    'blended',
    '浓缩咖啡星冰乐',
    'Espresso blend',
    '浓缩咖啡 · 冰沙',
    'Blended espresso',
    [30, 33, 36],
  ),
  item(
    'lemon',
    'tea',
    '冰摇柠檬茶',
    'Iced lemon tea',
    '柠檬 · 冰摇红茶',
    'Black tea shaken with lemon',
    [23, 26, 29],
    'lemon',
    'icedTea',
  ),
  item(
    'matchalatte',
    'tea',
    '抹茶拿铁',
    'Matcha latte',
    '抹茶 · 蒸煮牛奶',
    'Matcha whisked with milk',
    [26, 29, 32],
  ),
  item(
    'chocotea',
    'tea',
    '比利时黑巧红茶拿铁',
    'Dark chocolate black tea latte',
    '黑巧 · 红茶 · 蒸奶',
    'Dark chocolate, black tea and milk',
    [29, 32, 35],
    'mocha',
  ),
  item(
    'croissant',
    'food',
    '黄油可颂',
    'Butter croissant',
    '层层酥皮 · 可加热',
    'Flaky butter pastry, optionally warmed',
    [18],
  ),
  item(
    'sandwich',
    'food',
    '火腿芝士三明治',
    'Ham & cheese sandwich',
    '火腿 · 芝士 · 烤吐司',
    'Ham and cheese on toasted bread',
    [29],
  ),
  item(
    'cake',
    'food',
    '巴斯克芝士蛋糕',
    'Basque cheesecake',
    '焦香表层 · 冷藏供应',
    'Caramelised top and a soft centre',
    [32],
  ),
  item(
    'mist',
    'origin',
    '晨雾',
    'Morning Mist',
    '埃塞俄比亚 · 白桃、茉莉',
    'Ethiopia · white peach and jasmine',
    [58, 66],
  ),
  item(
    'dusk',
    'origin',
    '赤霞',
    'Evening Glow',
    '哥伦比亚 · 红李、可可',
    'Colombia · red plum and cocoa',
    [52, 60],
  ),
  item(
    'forest',
    'origin',
    '林野',
    'Forest Notes',
    '巴西 · 榛果、焦糖',
    'Brazil · hazelnut and caramel',
    [48, 56],
  ),
  item('mug', 'cups', '月沿陶瓷杯', 'Lunar ceramic mug', '320 mL · 釉面陶瓷', '320 mL glazed stoneware', [
    128,
  ]),
  item(
    'tumbler',
    'cups',
    '晨行随行杯',
    'Daybreak travel tumbler',
    '480 mL · 不锈钢保温杯',
    '480 mL insulated stainless steel',
    [198],
  ),
  item(
    'wholebean',
    'beans',
    '晨雾咖啡豆',
    'Morning Mist beans',
    '250 g · 全豆 · 浅烘',
    '250 g of light-roasted whole beans',
    [98],
    'mist',
  ),
  item(
    'darkbean',
    'beans',
    '林野咖啡豆',
    'Forest Notes beans',
    '250 g · 全豆 · 中烘',
    '250 g of medium-roasted whole beans',
    [88],
    'forest',
  ),
  item(
    'gift',
    'gifts',
    '月光电子礼卡',
    'Moonlight gift card',
    '购后存入自己的卡包，也可以赠送',
    'Keep in your wallet or give to someone',
    [50, 100, 200],
  ),
  item(
    'coupons',
    'gifts',
    '咖啡礼券包',
    'Coffee voucher pack',
    '3 张满 25 减 5 元饮品券',
    'Three ¥5 vouchers for café orders over ¥25',
    [10],
  ),
];
export const byId = Object.fromEntries(products.map((p) => [p.id, p]));
export const stores = [
  {
    id: 'wukang',
    name: ['武康路店', 'Wukang Road'],
    address: ['武康路 218 号', '218 Wukang Road'],
    minutes: 8,
  },
  {
    id: 'fuxing',
    name: ['复兴西路店', 'West Fuxing Road'],
    address: ['复兴西路 60 号', '60 West Fuxing Road'],
    minutes: 12,
  },
  {
    id: 'yuyuan',
    name: ['愚园路店', 'Yuyuan Road'],
    address: ['愚园路 760 号', '760 Yuyuan Road'],
    minutes: 15,
  },
];
const label = (id, zh, en, extra = 0) => ({ id, zh, en, extra });
const sizes = [
  label('tall', '中杯', 'Tall'),
  label('grande', '大杯', 'Grande'),
  label('venti', '超大杯', 'Venti'),
];
const temp = [label('hot', '热饮', 'Hot'), label('iced', '冰饮', 'Iced')];
const ice = [label('regular', '正常冰', 'Regular ice'), label('less', '少冰', 'Less ice')];
const milk = [
  label('regular', '全脂奶', 'Whole milk'),
  label('skim', '脱脂奶', 'Skim milk'),
  label('oat', '燕麦奶', 'Oat milk'),
  label('almond', '巴旦木奶', 'Almond milk'),
];
const shot = [label('normal', '标准浓度', 'Standard'), label('extra', '加一份浓缩', 'Extra shot', 4)];
const sweet = [
  label('normal', '标准糖', 'Standard'),
  label('half', '半糖', 'Half sweet'),
  label('none', '无额外糖浆', 'No syrup'),
];
export const defaults = {
  size: 'grande',
  temp: 'hot',
  milk: 'regular',
  ice: 'regular',
  sweet: 'normal',
  shot: 'normal',
};
export function fields(p, options = {}) {
  const out = [];
  const add = (key, zh, en, choices) => out.push({ key, zh, en, choices });
  if (p.id === 'gift')
    add(
      'size',
      '面额',
      'Value',
      p.prices.map((n) => label(String(n), '¥' + n, '¥' + n)),
    );
  if (p.style === 'origin')
    add('size', '杯量', 'Size', [label('8', '8 oz', '8 oz'), label('12', '12 oz', '12 oz')]);
  if (p.prices.length === 3 && p.channel === 'cafe') add('size', '杯型', 'Cup size', sizes);
  if (p.channel !== 'cafe') return out;
  if (p.group === 'food') {
    if (p.id !== 'cake')
      add('warm', '加热', 'Warm up', [
        label('warm', '加热', 'Warm'),
        label('room', '常温', 'Room temperature'),
      ]);
    return out;
  }
  const icedOnly = ['cold', 'blended', 'icedTea', 'refresher'].includes(p.style);
  add('temp', '温度', 'Temperature', icedOnly ? [temp[1]] : p.style === 'short' ? [temp[0]] : temp);
  if ((icedOnly || options.temp === 'iced') && p.style !== 'blended') add('ice', '冰量', 'Ice', ice);
  if (
    ['espresso', 'blended', 'tea'].includes(p.style) &&
    !['americano', 'berryamericano', 'mango', 'peachjelly'].includes(p.id)
  ) {
    const fixed = { oat: 'oat', almond: 'almond', almondvanilla: 'almond' }[p.id];
    add('milk', '奶基底', 'Milk', fixed ? milk.filter((m) => m.id === fixed) : milk);
  }
  if (p.style === 'espresso') add('shot', '咖啡浓度', 'Espresso', shot);
  if (
    ['blended', 'tea', 'refresher', 'icedTea'].includes(p.style) ||
    ['vanilla', 'hazelnut', 'macchiato', 'mocha', 'berrylatte', 'berryamericano'].includes(p.id)
  )
    add('sweet', '甜度', 'Sweetness', sweet);
  return out;
}
export function configuration(p, requested = {}) {
  const result = {};
  for (const f of fields(p, requested))
    result[f.key] = (f.choices.find((o) => o.id === String(requested[f.key])) || f.choices[0]).id;
  return result;
}
export function standard(p, prefs = defaults) {
  return configuration(p, {
    ...defaults,
    ...prefs,
    size: p.group === 'origin' ? '8' : p.id === 'gift' ? '50' : prefs.size || 'grande',
  });
}
export function unitPrice(p, opts) {
  let price = p.prices[0];
  for (const f of fields(p, opts)) {
    const index = f.choices.findIndex((o) => o.id === opts[f.key]);
    if (index < 0) continue;
    if (f.key === 'size') price = p.prices[index];
    else price += f.choices[index].extra;
  }
  return price;
}
export function describe(p, opts, t) {
  return (
    fields(p, opts)
      .map((f) => f.choices.find((o) => o.id === opts[f.key]))
      .filter(Boolean)
      .map((o) => t(o.zh, o.en))
      .join(' · ') || t(...p.notes)
  );
}
export function cartLine(p, options, qty = 1, guest = '') {
  const opts = configuration(p, options);
  return { id: p.id, options: opts, qty, guest, key: JSON.stringify([p.id, opts, guest]) };
}
export function mergeLines(lines, additions) {
  const next = lines.map((l) => ({ ...l }));
  for (const l of additions) {
    const existing = next.find((x) => x.key === l.key);
    if (existing) existing.qty = Math.min(99, existing.qty + l.qty);
    else next.push({ ...l, qty: Math.min(99, l.qty) });
  }
  return next;
}

export const menuBoardPrice = (p) =>
  ['espresso', 'cold', 'blended', 'tea', 'refresher'].includes(p.group) && p.id !== 'macchiato';
