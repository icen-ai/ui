import { byId, cartLine, mergeLines, unitPrice, defaults, stores } from './menu';

export const initialAccount = {
  cart: [],
  orders: [],
  favourites: [],
  address: '',
  delivery: 'pickup',
  store: 'wukang',
  balance: 0,
  stars: 2,
  vouchers: 1,
  prefs: defaults,
  ledger: [],
  gifts: [],
};
function upgradeLine(l) {
  if (!byId[l.id]) return null;
  return {
    ...l,
    ...cartLine(byId[l.id], l.options || { size: String(l.size), temp: l.temp }, l.qty, l.guest),
  };
}
// Keep original Roast Lab bags, receipts, favourites and pickup progress in the same account.
export function readAccount(saved) {
  if (saved.version === 2) return saved;
  return {
    ...initialAccount,
    ...saved,
    version: 2,
    cart: saved.cart.map(upgradeLine).filter(Boolean),
    orders: saved.orders.map((o) => ({
      ...o,
      channel: 'cafe',
      store: 'wukang',
      subtotal: o.lines.reduce((a, l) => a + l.price * l.qty, 0),
      fee: o.delivery === 'delivery' ? 6 : 0,
      discount: 0,
      payment: 'demo',
      lines: o.lines.map(upgradeLine).filter(Boolean),
    })),
  };
}
export const channelNames = {
  cafe: ['门店点单', 'Café'],
  parcel: ['商城实物', 'Merchandise'],
  digital: ['电子礼品', 'Digital gifts'],
};
export function bag(a, ch) {
  return a.cart.filter((l) => byId[l.id].channel === ch);
}
export function bill(a, ch, useVoucher) {
  const lines = bag(a, ch),
    qty = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * unitPrice(byId[l.id], l.options), 0);
  const fee = !qty
    ? 0
    : ch === 'parcel'
      ? subtotal >= 99
        ? 0
        : 8
      : ch === 'cafe' && a.delivery === 'delivery'
        ? 6
        : 0;
  const eligible =
    ch === 'cafe' &&
    lines.reduce(
      (s, l) => s + (byId[l.id].group !== 'food' ? unitPrice(byId[l.id], l.options) * l.qty : 0),
      0,
    ) >= 25 &&
    a.vouchers > 0;
  const discount = eligible && useVoucher ? 5 : 0;
  return { lines, qty, subtotal, fee, eligible, discount, total: subtotal + fee - discount };
}
export function quoteError(a, ch, { payment, voucher, recipient }) {
  const b = bill(a, ch, voucher);
  if (!b.qty) return ['购物车为空。', 'Your bag is empty.'];
  if ((ch === 'parcel' || (ch === 'cafe' && a.delivery === 'delivery')) && !a.address.trim())
    return ['请填写送达地址。', 'Enter a delivery address.'];
  if (ch === 'digital' && recipient !== undefined && !recipient.trim())
    return ['请填写收礼人昵称。', 'Enter the recipient’s name.'];
  if (payment === 'wallet' && (ch === 'digital' || a.balance < b.total))
    return ['礼卡余额不足或不适用于此订单。', 'Gift balance is insufficient or ineligible.'];
}
export function place(a, ch, choice, id, date) {
  if (quoteError(a, ch, choice)) return a;
  const { lines, subtotal, fee, discount, total } = bill(a, ch, choice.voucher);
  const order = {
    id,
    ticket: String(24 + a.orders.length).padStart(3, '0'),
    date,
    channel: ch,
    phase: ch === 'digital' ? 3 : 0,
    delivery: ch === 'cafe' ? a.delivery : ch,
    store: a.store,
    address: ch === 'parcel' || (ch === 'cafe' && a.delivery === 'delivery') ? a.address.trim() : '',
    payment: choice.payment,
    recipient: choice.recipient?.trim() || '',
    message: choice.message?.trim() || '',
    subtotal,
    fee,
    discount,
    total,
    lines: lines.map((l) => ({ ...l, price: unitPrice(byId[l.id], l.options) })),
  };
  let balance = a.balance - (choice.payment === 'wallet' ? total : 0),
    vouchers = a.vouchers - (discount ? 1 : 0);
  const gifts = [...a.gifts];
  if (ch === 'digital') {
    for (const l of order.lines) {
      if (order.recipient)
        gifts.unshift({
          orderId: id,
          id: l.id,
          qty: l.qty,
          value: l.price,
          recipient: order.recipient,
          message: order.message,
        });
      else if (l.id === 'gift') balance += l.price * l.qty;
      else vouchers += 3 * l.qty;
    }
  }
  return {
    ...a,
    cart: a.cart.filter((l) => byId[l.id].channel !== ch),
    orders: [order, ...a.orders],
    balance,
    vouchers,
    gifts,
  };
}
export function claimGift(a, id) {
  const order = a.orders.find((o) => o.id === id && o.channel === 'digital' && o.recipient);
  if (!order || order.claimed) return a;
  let balance = a.balance,
    vouchers = a.vouchers;
  for (const l of order.lines) {
    if (l.id === 'gift') balance += l.price * l.qty;
    if (l.id === 'coupons') vouchers += 3 * l.qty;
  }
  return {
    ...a,
    balance,
    vouchers,
    orders: a.orders.map((o) => (o.id === id ? { ...o, claimed: true } : o)),
  };
}
export function advance(a, id) {
  const order = a.orders.find((o) => o.id === id);
  if (!order || order.phase < 0 || order.phase >= 3) return a;
  const phase = order.phase + 1;
  const stars =
    phase === 3 ? Math.floor((order.subtotal - order.discount) / (order.payment === 'wallet' ? 40 : 50)) : 0;
  return {
    ...a,
    stars: a.stars + stars,
    ledger: stars ? [{ id, stars, ticket: order.ticket }, ...a.ledger] : a.ledger,
    orders: a.orders.map((o) => (o.id === id ? { ...o, phase } : o)),
  };
}
export function cancel(a, id) {
  const o = a.orders.find((x) => x.id === id);
  if (!o || o.phase !== 0) return a;
  return {
    ...a,
    balance: a.balance + (o.payment === 'wallet' ? o.total : 0),
    vouchers: a.vouchers + (o.discount ? 1 : 0),
    orders: a.orders.map((x) => (x.id === id ? { ...x, phase: -1 } : x)),
  };
}
export function reorder(a, o) {
  return {
    ...a,
    cart: mergeLines(
      a.cart,
      o.lines.map((l) => cartLine(byId[l.id], l.options, l.qty, l.guest)),
    ),
  };
}
export function phaseName(o, t) {
  if (o.phase < 0) return t('已取消', 'Cancelled');
  if (o.channel === 'digital') {
    if (o.recipient) return o.claimed ? t('已领取', 'Claimed') : t('待领取', 'Awaiting claim');
    return t('已发放', 'Issued');
  }
  const stages =
    o.channel === 'parcel'
      ? [
          ['待处理', 'Placed'],
          ['配货中', 'Packing'],
          ['运输中', 'Shipped'],
          ['已签收', 'Received'],
        ]
      : [
          ['已下单', 'Placed'],
          ['制作中', 'Brewing'],
          o.delivery === 'delivery' ? ['配送中', 'On the way'] : ['待取餐', 'Ready'],
          ['已完成', 'Completed'],
        ];
  return t(...stages[o.phase]);
}
export const getStore = (id) => stores.find((s) => s.id === id) || stores[0];
