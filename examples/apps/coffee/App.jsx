import React, { useState } from 'react';
import {
  Coffee,
  Compass,
  ShoppingBag,
  ReceiptText,
  User,
  Heart,
  MapPin,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Sparkles,
  Check,
  Truck,
  Store,
  Stamp,
  RotateCcw,
  Clock3,
} from 'lucide-react';
import { mount, useStored, useText, Button, Brand, Dialog, IconButton, Tag, Notice } from '@shared/ui.jsx';
import { menu, findBean, unitPrice, lineKey, mergeLines } from './menu';
import hero from './assets/brew-bar.webp';
import './style.css';

const images = import.meta.glob('./assets/*.webp', { eager: true, import: 'default' });
const photo = (id) => images['./assets/' + id + '.webp'];
const initial = { cart: [], orders: [], favourites: [], address: '', delivery: 'pickup' };
const nav = [
  ['browse', Compass, '发现', 'Discover'],
  ['bag', ShoppingBag, '购物车', 'Bag'],
  ['orders', ReceiptText, '订单', 'Orders'],
  ['me', User, '我的', 'Profile'],
];
const states = [
  ['已下单', 'Placed'],
  ['萃取中', 'Brewing'],
  ['待取杯', 'Ready'],
  ['已完成', 'Collected'],
];
const categories = [
  ['all', '全部', 'All'],
  ['floral', '花香', 'Floral'],
  ['fruit', '果调', 'Fruity'],
  ['nut', '坚果', 'Nutty'],
];
function App() {
  const t = useText();
  const [account, setAccount] = useStored('coffee.account', initial);
  const [view, setView] = useState('browse'),
    [filter, setFilter] = useState('all'),
    [detail, setDetail] = useState(null),
    [editingLine, setEditingLine] = useState(null),
    [size, setSize] = useState(8),
    [temp, setTemp] = useState('hot'),
    [qty, setQty] = useState(1);
  const [dialog, setDialog] = useState(null),
    [taste, setTaste] = useState('floral'),
    [tracking, setTracking] = useState(null),
    [message, setMessage] = useState('');
  const bean = findBean(detail),
    count = account.cart.reduce((sum, l) => sum + l.qty, 0);
  const subtotal = account.cart.reduce((sum, l) => sum + unitPrice(findBean(l.id), l.size) * l.qty, 0),
    fee = account.delivery === 'delivery' ? 6 : 0;
  const collected = account.orders.filter((o) => o.phase === 3);
  const stampIds = new Set(collected.flatMap((o) => o.lines.map((l) => l.id)));
  const fav = (id) => account.favourites.includes(id);
  const temperature = (v) => (v === 'hot' ? t('热饮', 'Hot') : t('冰饮', 'Iced'));
  function go(id) {
    setView(id);
    setTracking(null);
    setMessage('');
    setDialog(null);
    setDetail(null);
  }
  function open(id, line) {
    setDetail(id);
    setEditingLine(line?.key ?? null);
    setSize(line?.size ?? 8);
    setQty(line?.qty ?? 1);
    setTemp(line?.temp ?? 'hot');
    setMessage('');
    setDialog(null);
  }
  function toggle(id) {
    setAccount((a) => ({
      ...a,
      favourites: a.favourites.includes(id) ? a.favourites.filter((x) => x !== id) : [...a.favourites, id],
    }));
  }
  function add() {
    const line = { id: bean.id, size, temp, qty, key: lineKey(bean.id, size, temp) };
    setAccount((a) => ({
      ...a,
      cart: mergeLines(
        a.cart.filter((item) => item.key !== editingLine),
        [line],
      ),
    }));
    setMessage(
      (editingLine ? t('已更新 ', 'Updated ') : t('已加入购物车 ', 'Added to bag · ')) +
        t(...bean.name) +
        ' × ' +
        qty,
    );
    setDetail(null);
  }
  function adjust(key, delta) {
    setAccount((a) => ({
      ...a,
      cart: a.cart
        .map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + delta) } : l))
        .filter((l) => l.qty > 0),
    }));
  }
  function checkout(e) {
    e.preventDefault();
    if (!count || (account.delivery === 'delivery' && !account.address.trim())) return;
    const order = {
      id: crypto.randomUUID(),
      ticket: String(24 + account.orders.length).padStart(3, '0'),
      date: new Date().toISOString(),
      phase: 0,
      total: subtotal + fee,
      delivery: account.delivery,
      address: account.address.trim(),
      lines: account.cart.map((l) => ({ ...l, price: unitPrice(findBean(l.id), l.size) })),
    };
    setAccount((a) => ({ ...a, cart: [], orders: [order, ...a.orders] }));
    go('orders');
    setTracking(order.id);
  }
  function advance(id) {
    setAccount((a) => ({
      ...a,
      orders: a.orders.map((o) => (o.id === id && o.phase < 3 ? { ...o, phase: o.phase + 1 } : o)),
    }));
  }
  function reorder(o) {
    setAccount((a) => ({ ...a, cart: mergeLines(a.cart, o.lines) }));
    go('bag');
  }
  const selected = account.orders.find((o) => o.id === tracking);
  function cards(items) {
    return (
      <div className="bean-grid">
        {items.map((b) => (
          <article key={b.id} className="bean-card">
            <button className="bean-open" onClick={() => open(b.id)}>
              <img src={photo(b.id)} alt="" />
              <span>{b.origin}</span>
              <h3>{t(...b.name)}</h3>
              <p>{t(...b.notes)}</p>
              <b>¥{b.price}</b>
            </button>
            <IconButton
              icon={Heart}
              label={t('收藏 ', 'Save ') + t(...b.name)}
              aria-pressed={fav(b.id)}
              onClick={() => toggle(b.id)}
            />
          </article>
        ))}
      </div>
    );
  }
  return (
    <div className="roast">
      <header className="roast-head">
        <Brand icon={Coffee}>Roast Lab</Brand>
        <span className="store">
          <MapPin size={14} />
          {t('上海 · 武康路店', 'Wukang Rd · Shanghai')}
        </span>
        <button
          className="bag-short"
          aria-label={t('购物车，', 'Shopping bag, ') + count + t(' 杯', ' cups')}
          onClick={() => go('bag')}
        >
          <ShoppingBag size={16} /> {count}
        </button>
      </header>
      <div className="roast-grid">
        <nav className="roast-nav" aria-label={t('咖啡导航', 'Shop navigation')}>
          {nav.map(([id, Icon, z, e]) => (
            <button key={id} aria-current={view === id} onClick={() => go(id)}>
              <Icon size={18} />
              <span>{t(z, e)}</span>
              {id === 'bag' && count > 0 && <small>{count}</small>}
            </button>
          ))}
        </nav>
        <main className="roast-body">
          <Notice>{message}</Notice>
          {view === 'browse' && (
            <>
              <section
                className="roast-hero"
                style={{
                  backgroundImage: 'linear-gradient(90deg,#24190ed9,transparent 85%),url(' + hero + ')',
                }}
              >
                <span>ROAST LAB / SEASONAL</span>
                <h1>{t('今日手冲', 'The brew bar')}</h1>
                <p>{t('单一产地，小批烘焙。', 'Single origins, roasted in small batches.')}</p>
                <Button onClick={() => open('mist')}>
                  {t('探索晨雾', 'Discover Morning Mist')} <ArrowRight size={15} />
                </Button>
              </section>
              <div className="menu-title">
                <h2>{t('咖啡菜单', 'Coffee menu')}</h2>
                <Button icon={Sparkles} onClick={() => setDialog('taste')}>
                  {t('按口味推荐', 'Taste finder')}
                </Button>
              </div>
              <div className="coffee-chips">
                {categories.map(([id, z, e]) => (
                  <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                    {t(z, e)}
                  </button>
                ))}
              </div>
              {cards(menu.filter((b) => filter === 'all' || b.category === filter))}
            </>
          )}
          {view === 'bag' && (
            <>
              <h1>{t('购物车', 'Shopping bag')}</h1>
              {!count ? (
                <div className="coffee-empty">
                  <ShoppingBag />
                  <h2>{t('还没有选咖啡', 'Your bag is empty')}</h2>
                  <Button onClick={() => go('browse')}>{t('去逛菜单', 'Browse menu')}</Button>
                </div>
              ) : (
                <>
                  <div className="bag-lines">
                    {account.cart.map((l) => {
                      const b = findBean(l.id);
                      return (
                        <div className="bag-line" key={l.key}>
                          <button className="bag-product" onClick={() => open(b.id, l)}>
                            <img src={photo(b.id)} alt="" />
                            <span>
                              <b>{t(...b.name)}</b>
                              <small>
                                {l.size} oz · {temperature(l.temp)}
                              </small>
                            </span>
                          </button>
                          <div className="quantity">
                            <IconButton
                              icon={Minus}
                              label={t('减少 ', 'Decrease ') + t(...b.name)}
                              onClick={() => adjust(l.key, -1)}
                            />
                            <b>{l.qty}</b>
                            <IconButton
                              icon={Plus}
                              label={t('增加 ', 'Increase ') + t(...b.name)}
                              disabled={l.qty >= 99}
                              onClick={() => adjust(l.key, 1)}
                            />
                          </div>
                          <b>¥{unitPrice(b, l.size) * l.qty}</b>
                          <IconButton
                            icon={Trash2}
                            label={t('移除 ', 'Remove ') + t(...b.name)}
                            onClick={() => adjust(l.key, -l.qty)}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="coffee-total">
                    <span>{t('商品小计', 'Subtotal')}</span>
                    <strong>¥{subtotal}</strong>
                  </div>
                  <div className="actions">
                    <Button onClick={() => go('browse')}>{t('继续逛', 'Keep browsing')}</Button>
                    <Button primary onClick={() => setDialog('checkout')}>
                      {t('去结算', 'Checkout')}
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
          {view === 'orders' && (
            <>
              <h1>{t('我的订单', 'My orders')}</h1>
              {!account.orders.length && (
                <div className="coffee-empty">
                  <ReceiptText />
                  <p>
                    {t('下单后可以在这里追踪制作进度。', 'Your orders and brew progress will appear here.')}
                  </p>
                  <Button onClick={() => go('browse')}>{t('浏览菜单', 'Browse menu')}</Button>
                </div>
              )}
              {account.orders.map((o) => (
                <article key={o.id} className="order-ticket">
                  <div className="bar">
                    <span className="coffee-mono">ROAST / {o.ticket}</span>
                    <Tag tone={o.phase === 3 ? 'good' : 'warn'}>
                      {o.phase === 2 && o.delivery === 'delivery'
                        ? t('配送中', 'Out for delivery')
                        : t(...states[o.phase])}
                    </Tag>
                  </div>
                  <h3>{o.lines.map((l) => t(...findBean(l.id).name) + ' ×' + l.qty).join(' · ')}</h3>
                  <p>
                    {new Date(o.date).toLocaleDateString()} ·{' '}
                    {o.delivery === 'pickup' ? t('门店自提', 'Pickup') : t('外送', 'Delivery')} · ¥{o.total}
                  </p>
                  <div className="actions">
                    <Button icon={Clock3} onClick={() => setTracking(o.id)}>
                      {t('订单详情', 'Order details')}
                    </Button>
                    <Button icon={RotateCcw} onClick={() => reorder(o)}>
                      {t('再来一单', 'Order again')}
                    </Button>
                  </div>
                </article>
              ))}
            </>
          )}
          {view === 'me' && (
            <>
              <div className="passport" data-icen-flavor="leather" data-icen-flavor-surface="cover">
                <Stamp size={25} />
                <span>ROAST LAB / TASTING PASSPORT</span>
                <h1>{t('贝叶诗的咖啡护照', 'Bayes’ coffee passport')}</h1>
                <p>
                  {collected.reduce((n, o) => n + o.lines.reduce((m, l) => m + l.qty, 0), 0)}{' '}
                  {t('杯已取', 'cups collected')} · {stampIds.size} / {menu.length}{' '}
                  {t('产地印章', 'origin stamps')}
                </p>
                <div>
                  {menu.map((b) => (
                    <i key={b.id} data-stamped={stampIds.has(b.id)} title={t(...b.name)}>
                      {b.origin.split(' · ')[0]}
                    </i>
                  ))}
                </div>
              </div>
              <h2 className="saved-title">{t('收藏的咖啡', 'Saved coffees')}</h2>
              {account.favourites.length ? (
                cards(menu.filter((b) => fav(b.id)))
              ) : (
                <p className="empty">
                  {t(
                    '点按菜单或商品页的爱心，把喜欢的风味收在这里。',
                    'Tap a heart in the menu or product view to save a coffee.',
                  )}
                </p>
              )}
            </>
          )}
        </main>
      </div>
      {bean && (
        <Dialog title={t(...bean.name)} onClose={() => setDetail(null)}>
          <div className="stack">
            <img className="detail-photo" src={photo(bean.id)} alt={t(...bean.name)} />
            <div className="bar">
              <span>
                {bean.origin} · {t(...bean.roast)}
              </span>
              <IconButton
                icon={Heart}
                label={t('收藏此咖啡', 'Save this coffee')}
                aria-pressed={fav(bean.id)}
                onClick={() => toggle(bean.id)}
              />
            </div>
            <p>{t(...bean.notes)}</p>
            <div className="flavour-notes">
              {bean.profile.map((n, i) => (
                <span key={i}>
                  {t(
                    ...[
                      ['酸度', 'Acidity'],
                      ['甜感', 'Sweetness'],
                      ['醇厚', 'Body'],
                    ][i],
                  )}
                  <meter min="0" max="10" value={n} />
                </span>
              ))}
            </div>
            <div className="customise">
              <fieldset>
                <legend>{t('杯量', 'Size')}</legend>
                {[8, 12].map((n) => (
                  <button key={n} aria-pressed={size === n} onClick={() => setSize(n)}>
                    {n} oz
                  </button>
                ))}
              </fieldset>
              <fieldset>
                <legend>{t('温度', 'Temperature')}</legend>
                {['hot', 'iced'].map((v) => (
                  <button key={v} aria-pressed={temp === v} onClick={() => setTemp(v)}>
                    {temperature(v)}
                  </button>
                ))}
              </fieldset>
            </div>
            <div className="bar">
              <div className="quantity">
                <IconButton
                  icon={Minus}
                  label={t('减少数量', 'Decrease quantity')}
                  disabled={qty === 1}
                  onClick={() => setQty(qty - 1)}
                />
                <b>{qty}</b>
                <IconButton
                  icon={Plus}
                  label={t('增加数量', 'Increase quantity')}
                  disabled={qty >= 99}
                  onClick={() => setQty(qty + 1)}
                />
              </div>
              <Button primary icon={ShoppingBag} onClick={add}>
                {editingLine ? t('保存修改', 'Save changes') : t('加入购物车', 'Add to bag')} · ¥
                {unitPrice(bean, size) * qty}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
      {dialog === 'taste' && (
        <Dialog title={t('按口味找咖啡', 'Find your flavour')} onClose={() => setDialog(null)}>
          <div className="stack">
            <div className="coffee-chips">
              {categories.slice(1).map(([v, z, e]) => (
                <button key={v} aria-pressed={taste === v} onClick={() => setTaste(v)}>
                  {t(z, e)}
                </button>
              ))}
            </div>
            {menu
              .filter((b) => b.category === taste)
              .map((b) => (
                <div key={b.id} className="stack">
                  <p>
                    {t(...b.notes)} · {t(...b.roast)}
                  </p>
                  <Button onClick={() => open(b.id)}>
                    {t('查看 ', 'Explore ')}
                    {t(...b.name)}
                  </Button>
                </div>
              ))}
          </div>
        </Dialog>
      )}
      {dialog === 'checkout' && (
        <Dialog title={t('确认订单', 'Review order')} onClose={() => setDialog(null)}>
          <form className="stack" onSubmit={checkout}>
            <div className="coffee-chips">
              {[
                ['pickup', Store, '门店自提', 'Pickup'],
                ['delivery', Truck, '外送', 'Delivery'],
              ].map(([v, Icon, z, e]) => (
                <button
                  type="button"
                  aria-pressed={account.delivery === v}
                  key={v}
                  onClick={() => setAccount((a) => ({ ...a, delivery: v }))}
                >
                  <Icon size={14} /> {t(z, e)}
                </button>
              ))}
            </div>
            {account.delivery === 'delivery' ? (
              <label className="field">
                {t('送达地址', 'Delivery address')}
                <input
                  required
                  maxLength="120"
                  pattern=".*\S.*"
                  value={account.address}
                  onChange={(e) => setAccount((a) => ({ ...a, address: e.target.value }))}
                />
              </label>
            ) : (
              <p>
                {t('武康路店 · 预计 12 分钟后可取。', 'Wukang Road · ready in approximately 12 minutes.')}
              </p>
            )}
            <p>
              {t('商品', 'Items')} ¥{subtotal} · {t('配送费', 'Delivery fee')} ¥{fee}
            </p>
            <p className="muted">{t('虚拟订单，无需付款。', 'Sample order. No payment is collected.')}</p>
            <Button primary type="submit" disabled={!count}>
              {t('确认下单', 'Place order')} · ¥{subtotal + fee}
            </Button>
          </form>
        </Dialog>
      )}
      {selected && (
        <Dialog title={t('订单 ', 'Order ') + selected.ticket} onClose={() => setTracking(null)}>
          <div className="stack">
            <p>
              {selected.delivery === 'delivery' ? selected.address : t('武康路店自提', 'Wukang Road pickup')}
            </p>
            {selected.lines.map((l) => (
              <div key={l.key} className="bar">
                <span>
                  {t(...findBean(l.id).name)} · {l.size} oz / {temperature(l.temp)} ×{l.qty}
                </span>
                <b>¥{l.price * l.qty}</b>
              </div>
            ))}
            <div className="coffee-total">
              <span>{t('合计', 'Total')}</span>
              <b>¥{selected.total}</b>
            </div>
            <ol className="brew-steps">
              {states.map((s, i) => (
                <li key={i} data-done={selected.phase >= i}>
                  {selected.phase >= i ? <Check size={13} /> : <span>○</span>}
                  {i === 2 && selected.delivery === 'delivery' ? t('配送中', 'Out for delivery') : t(...s)}
                </li>
              ))}
            </ol>
            {selected.phase < 3 ? (
              <Button primary onClick={() => advance(selected.id)}>
                {selected.phase === 2
                  ? selected.delivery === 'delivery'
                    ? t('确认收货', 'Confirm delivery')
                    : t('确认取杯', 'Collect order')
                  : t('模拟店员更新进度', 'Simulate barista update')}
              </Button>
            ) : (
              <Button icon={Stamp} onClick={() => go('me')}>
                {t('查看我的护照', 'Open my passport')}
              </Button>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
