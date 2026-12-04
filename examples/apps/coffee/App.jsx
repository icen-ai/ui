import React, { useState, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import {
  Moon,
  MapPin,
  ChevronDown,
  ChevronLeft,
  House,
  Coffee,
  ShoppingBag,
  Store,
  ReceiptText,
  UserRound,
  ScanLine,
  Check,
  ChevronRight,
} from 'lucide-react';
import { mount, useStored, useText, IconButton, Dialog } from '@shared/ui.jsx';
import { stores, cartLine, mergeLines, byId } from './menu';
import {
  initialAccount,
  readAccount,
  bag,
  bill,
  getStore,
  place,
  reorder,
  advance,
  cancel,
  claimGift,
} from './account';
import { Home, Catalogue, ProductSheet } from './Shop';
import { Basket, Checkout, Orders, Receipt } from './Orders';
import { Member, MemberSheet } from './Member';
import './style.css';
const nav = [
  ['home', House, '首页', 'Home'],
  ['menu', Coffee, '点单', 'Menu'],
  ['mall', Store, '商城', 'Shop'],
  ['orders', ReceiptText, '订单', 'Orders'],
  ['me', UserRound, '我的', 'Me'],
];
function App() {
  const t = useText(),
    [saved, save] = useStored('coffee.account', initialAccount),
    a = useMemo(() => readAccount(saved), [saved]);
  const [view, setView] = useState(() => {
      const tab = new URLSearchParams(window.location.search).get('tab');
      return nav.some(([id]) => id === tab) ? tab : 'home';
    }),
    [panel, show] = useState(''),
    [product, setProduct] = useState(null),
    [channel, setChannel] = useState('cafe'),
    [ticket, setTicket] = useState(null),
    [notice, setNotice] = useState(''),
    [bagFrom, setBagFrom] = useState('home');
  const [catalogues, setCatalogues] = useState({
    menu: { group: 'espresso', search: '' },
    mall: { group: 'cups', search: '' },
  });
  const positions = useRef({});
  const scroll = useRef(null),
    total = a.cart.reduce((s, l) => s + l.qty, 0);
  function update(fn) {
    save((old) => fn(readAccount(old)));
  }
  const edit = (patch) => update((old) => ({ ...old, ...patch }));
  function clear() {
    show('');
    setProduct(null);
    setTicket(null);
  }
  function go(v) {
    clear();
    setNotice('');
    positions.current[view] = scroll.current?.scrollTop || 0;
    setView(v);
    if (window.parent === window && nav.some(([id]) => id === v)) {
      const url = new URL(window.location.href);
      if (v === 'home') url.searchParams.delete('tab');
      else url.searchParams.set('tab', v);
      window.history.replaceState(window.history.state, '', url);
    }
  }
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0, positions.current[view] || 0);
  }, [view]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(id);
  }, [notice]);
  function open(p, line) {
    clear();
    setNotice('');
    setProduct({ p, line });
  }
  function mode(delivery) {
    edit({ delivery });
    go('menu');
  }
  function openBag(ch) {
    const preferred = ch || (view === 'mall' ? 'parcel' : 'cafe');
    setBagFrom(view === 'bag' ? bagFrom : view);
    setChannel(bag(a, preferred).length ? preferred : a.cart[0] ? byId[a.cart[0].id].channel : preferred);
    go('bag');
  }
  function put(p, opts, qty, guest, old) {
    const l = cartLine(p, opts, qty, guest);
    update((v) => ({
      ...v,
      cart: mergeLines(
        v.cart.filter((x) => x.key !== old?.key),
        [l],
      ),
    }));
    clear();
    setNotice(old ? t('购物车已更新', 'Bag updated') : t('已加入购物车', 'Added to bag'));
  }
  function adjust(key, delta) {
    update((v) => ({
      ...v,
      cart: v.cart
        .map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + delta) } : l))
        .filter((l) => l.qty > 0),
    }));
  }
  function fav(id) {
    update((v) => ({
      ...v,
      favourites: v.favourites.includes(id) ? v.favourites.filter((x) => x !== id) : [...v.favourites, id],
    }));
  }
  function submit(choice) {
    const id = crypto.randomUUID(),
      date = new Date().toISOString();
    update((v) => place(v, channel, choice, id, date));
    go('orders');
    setTicket(id);
  }
  function again(o) {
    update((v) => reorder(v, o));
    setBagFrom('orders');
    go('bag');
    setChannel(o.channel);
  }
  const active = a.orders.find((o) => o.id === ticket);
  const store = getStore(a.store);
  const isMenu = view === 'menu';
  const dockChannel = isMenu ? 'cafe' : bag(a, 'parcel').length ? 'parcel' : 'digital';
  const dock = (isMenu || view === 'mall') && bill(a, dockChannel, false);
  return (
    <div className="moon-stage" data-view={view}>
      <div className="moon-phone">
        <div className="moon-shell" data-icen-flavor-surface="cover">
          <header className="moon-header">
            {isMenu ? (
              <div className="order-heading">
                <button
                  className="store-heading"
                  onClick={() => show('stores')}
                  aria-label={t('切换门店', 'Change store') + ' · ' + t(...store.name)}
                >
                  <span>
                    <MapPin size={17} />
                    <b>{t(...store.name)}</b>
                    <ChevronDown size={14} />
                  </span>
                  <small>
                    {a.delivery === 'pickup'
                      ? t('约 ' + store.minutes + ' 分钟后可取', 'Ready in about ' + store.minutes + ' min')
                      : t(...store.address)}
                  </small>
                </button>
                <div className="fulfilment" role="group" aria-label={t('履约方式', 'Order method')}>
                  {[
                    ['pickup', '自提', 'Pickup'],
                    ['delivery', '外送', 'Delivery'],
                  ].map(([id, zh, en]) => (
                    <button key={id} aria-pressed={a.delivery === id} onClick={() => edit({ delivery: id })}>
                      {t(zh, en)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="identity">
                {view === 'bag' ? (
                  <IconButton icon={ChevronLeft} label={t('返回', 'Back')} onClick={() => go(bagFrom)} />
                ) : (
                  <span className="moon-seal">
                    <Moon size={20} fill="currentColor" />
                  </span>
                )}
                <h1>
                  月黑客<small>MOONHACKER</small>
                </h1>
              </div>
            )}
            <div className="header-actions">
              {!isMenu && (
                <>
                  <button className="location" onClick={() => show('stores')}>
                    <MapPin size={13} />
                    {t(...getStore(a.store).name)}
                    <ChevronDown size={12} />
                  </button>
                  <IconButton
                    icon={ScanLine}
                    label={t('会员码', 'Member code')}
                    onClick={() => show('member')}
                  />
                </>
              )}
              <button
                className="bag-button"
                aria-label={t('购物车', 'Shopping bag') + ' · ' + total}
                onClick={() => openBag()}
              >
                <ShoppingBag size={19} />
                {total > 0 && <i>{total}</i>}
              </button>
            </div>
          </header>
          <main className="moon-scroll" ref={scroll}>
            {view === 'home' && <Home account={a} open={open} go={go} mode={mode} show={show} />}
            {(view === 'menu' || view === 'mall') && (
              <Catalogue
                selection={catalogues[view]}
                select={(patch) => setCatalogues((old) => ({ ...old, [view]: { ...old[view], ...patch } }))}
                key={view}
                mall={view === 'mall'}
                account={a}
                open={open}
              />
            )}
            {view === 'bag' && (
              <Basket
                a={a}
                channel={channel}
                change={setChannel}
                open={open}
                adjust={adjust}
                checkout={() => show('checkout')}
                go={go}
              />
            )}
            {view === 'orders' && <Orders a={a} onOrder={setTicket} again={again} go={go} />}
            {view === 'me' && <Member a={a} go={go} show={show} />}
          </main>
          {dock && dock.qty > 0 && (
            <div className="bag-dock">
              <button onClick={() => openBag(dockChannel)}>
                <span className="dock-icon">
                  <ShoppingBag size={20} />
                  <i>{dock.qty}</i>
                </span>
                <span className="dock-total">
                  <small>{t('商品小计', 'Subtotal')}</small>
                  <b>¥{dock.subtotal}</b>
                </span>
                <span className="dock-action">
                  {t('查看购物车', 'View bag')} <ChevronRight size={15} />
                </span>
              </button>
            </div>
          )}
          <div className="moon-toast" role="status">
            {notice}
          </div>
          <nav className="mobile-tabs" aria-label={t('应用导航', 'App navigation')}>
            {nav.map(([v, Icon, z, en]) => (
              <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}>
                <Icon size={19} />
                <span>{t(z, en)}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      {product && (
        <ProductSheet
          key={product.p.id}
          p={product.p}
          line={product.line}
          account={a}
          onSave={put}
          onClose={clear}
          toggleFav={fav}
        />
      )}
      {panel === 'checkout' && (
        <Checkout a={a} channel={channel} edit={edit} submit={submit} onClose={clear} />
      )}
      {panel === 'stores' && (
        <Dialog title={t('选择门店', 'Choose store')} onClose={clear}>
          <div className="stores">
            {stores.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  edit({ store: s.id });
                  clear();
                }}
                aria-pressed={a.store === s.id}
              >
                <MapPin size={19} />
                <span>
                  <b>{t(...s.name)}</b>
                  <small>
                    {t(...s.address)} · {s.minutes} {t('分钟', 'min')}
                  </small>
                </span>
                {a.store === s.id && <Check size={18} />}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {panel && panel !== 'checkout' && panel !== 'stores' && (
        <MemberSheet
          key={panel}
          type={panel}
          a={a}
          edit={edit}
          update={update}
          open={open}
          go={go}
          show={show}
          onClose={clear}
        />
      )}
      {active && (
        <Receipt
          o={active}
          claim={(id) => update((v) => claimGift(v, id))}
          onClose={clear}
          advance={(id) => update((v) => advance(v, id))}
          cancel={(id) => update((v) => cancel(v, id))}
          invoice={(id, title) =>
            update((v) => ({
              ...v,
              orders: v.orders.map((o) => (o.id === id ? { ...o, invoice: title } : o)),
            }))
          }
        />
      )}
    </div>
  );
}
mount(App);
