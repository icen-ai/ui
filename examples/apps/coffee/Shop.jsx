import React, { useState } from 'react';
import {
  Heart,
  Plus,
  Minus,
  Gift,
  Ticket,
  MapPin,
  ChevronRight,
  Search,
  ShoppingBag,
  CupSoda,
  Truck,
  Moon,
  ScanLine,
  X,
} from 'lucide-react';
import { Dialog, IconButton, useText } from '@shared/ui.jsx';
import {
  products,
  groups,
  drinkGroups,
  shopGroups,
  configuration,
  fields,
  standard,
  unitPrice,
  describe,
  byId,
  menuBoardPrice,
} from './menu';
import { getStore } from './account';
import hero from './assets/moon-flat.webp';
const pictures = import.meta.glob('./assets/*.webp', { eager: true, import: 'default' });
export function Art({ product: p }) {
  if (p.channel === 'digital')
    return (
      <span aria-hidden="true" className={'gift-art ' + p.id}>
        {p.id === 'gift' ? <Moon /> : <Ticket />}
        <i>MOONHACKER</i>
      </span>
    );
  return <img src={pictures['./assets/' + p.image + '.webp']} alt="" loading="lazy" />;
}
export function Row({ icon: Icon, children, end, onClick }) {
  return (
    <button className="link-row" onClick={onClick}>
      {Icon && <Icon size={18} />}
      <span>{children}</span>
      {end && <small>{end}</small>}
      <ChevronRight size={15} />
    </button>
  );
}
export function ProductRow({ p, open, prefs }) {
  const t = useText();
  return (
    <button className="product-row" onClick={() => open(p)}>
      <Art product={p} />
      <span>
        <b>{t(...p.name)}</b>
        <small>{t(...p.notes)}</small>
        <strong>¥{unitPrice(p, standard(p, prefs))}</strong>
      </span>
      <span className="add-dot">
        <Plus size={14} />
      </span>
    </button>
  );
}
export function Home({ account, open, go, mode, show }) {
  const t = useText();
  return (
    <div className="home-content">
      <button
        className="moon-hero"
        style={{ backgroundImage: 'url(' + hero + ')' }}
        onClick={() => open(byId.flat)}
      >
        <span className="hero-series">MOONHACKER COFFEE</span>
        <span className="hero-name">{t('馥芮白', 'Flat white')}</span>
        <span className="hero-note">{t('精萃浓缩，绵密微奶泡。', 'Ristretto, folded into silky milk.')}</span>
        <span className="hero-link">
          {t('选这一杯', 'Choose this cup')} <ChevronRight size={13} />
        </span>
      </button>
      <div className="service-pair">
        <button onClick={() => mode('pickup')}>
          <CupSoda />
          <b>{t('到店自提', 'Pick up')}</b>
          <small>{t('提前点，到店取', 'Order ahead')}</small>
          <ChevronRight size={15} />
        </button>
        <button onClick={() => mode('delivery')}>
          <Truck />
          <b>{t('外送到家', 'Delivery')}</b>
          <small>{t('咖啡送到身边', 'Delivered to you')}</small>
          <ChevronRight size={15} />
        </button>
      </div>
      <button
        className="club-strip"
        data-icen-flavor="leather"
        data-icen-flavor-surface="cover"
        onClick={() => show('member')}
      >
        <Moon />
        <span>
          <b>{t('月黑客会员', 'Moonhacker Club')}</b>
          <small>
            {account.stars} {t('颗月星', 'moon stars')} · {account.vouchers} {t('张礼券', 'vouchers')}
          </small>
        </span>
        <ScanLine size={23} />
      </button>
      <div className="section-label">
        <h2>{t('人气菜单', 'Café favourites')}</h2>
        <button onClick={() => go('menu')}>
          {t('全部菜单', 'Full menu')} <ChevronRight size={13} />
        </button>
      </div>
      <div className="picks">
        {['latte', 'berry', 'croissant'].map((id) => (
          <button key={id} onClick={() => open(byId[id])}>
            <Art product={byId[id]} />
            <b>{t(...byId[id].name)}</b>
            <small>¥{unitPrice(byId[id], standard(byId[id], account.prefs))}</small>
          </button>
        ))}
      </div>
      <Row icon={Gift} onClick={() => go('mall')}>
        {t('咖啡生活商城', 'Coffee lifestyle shop')}
      </Row>
    </div>
  );
}
export function Catalogue({
  mall,
  selection,
  select,
  account,
  open,
  changeMode,
  showStore,
  bagCount,
  onBag,
}) {
  const t = useText();
  const { group, search } = selection;
  const cats = mall ? shopGroups : drinkGroups;
  const all = products.filter((p) => cats.includes(p.group));
  const q = search.toLowerCase().trim();
  const shown = all.filter((p) =>
    q ? [...p.name, ...p.notes, ...groups[p.group]].join(' ').toLowerCase().includes(q) : p.group === group,
  );
  return (
    <div className="catalogue">
      <h2>{mall ? t('生活商城', 'Coffee shop') : t('门店菜单', 'Café menu')}</h2>
      {mall && (
        <button className="shop-feature" onClick={() => open(byId.mug)}>
          <span>
            <small>MOONHACKER OBJECTS</small>
            <b>{t('月沿陶瓷杯', 'Lunar ceramic mug')}</b>
            <em>320 mL · ¥128</em>
          </span>
          <Art product={byId.mug} />
        </button>
      )}
      {!mall && (
        <>
          <div className="chips mode" aria-label={t('履约方式', 'Order method')}>
            {[
              ['pickup', '自提', 'Pickup'],
              ['delivery', '外送', 'Delivery'],
            ].map(([k, z, e]) => (
              <button key={k} aria-pressed={account.delivery === k} onClick={() => changeMode(k)}>
                {t(z, e)}
              </button>
            ))}
          </div>
          <button className="store-line" onClick={showStore}>
            <MapPin size={15} />
            <b>{t(...getStore(account.store).name)}</b>
            <small>{t('切换门店', 'Change store')}</small>
            <ChevronRight size={13} />
          </button>
        </>
      )}
      <label className="moon-search">
        <Search size={16} />
        <input
          aria-label={t('搜索商品', 'Search products')}
          placeholder={t('搜索商品', 'Search products')}
          value={search}
          onChange={(e) => select({ search: e.target.value })}
        />
        {search && (
          <button
            type="button"
            aria-label={t('清空搜索', 'Clear search')}
            onClick={() => select({ search: '' })}
          >
            <X size={14} />
          </button>
        )}
      </label>
      <div className="menu-grid">
        <div className="category-list" aria-label={t('商品分类', 'Categories')}>
          {cats.map((k) => (
            <button
              key={k}
              aria-pressed={!q && k === group}
              onClick={() => {
                select({ group: k, search: '' });
              }}
            >
              {t(...groups[k])}
            </button>
          ))}
        </div>
        <section className="menu-results">
          <h3>{q ? t('搜索结果', 'Results') : t(...groups[group])}</h3>
          {shown.map((p) => (
            <ProductRow key={p.id} p={p} open={open} prefs={account.prefs} />
          ))}
          {!shown.length && <p>{t('没有找到商品，试试其他关键词。', 'No matches. Try another word.')}</p>}
        </section>
      </div>
      {bagCount > 0 && (
        <button className="floating-bag" onClick={onBag}>
          <ShoppingBag size={17} />
          {t('查看购物车', 'View bag')} · {bagCount}
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}
export function ProductSheet({ p, line, account, onClose, onSave, toggleFav }) {
  const t = useText();
  const [options, setOptions] = useState(() => line?.options || standard(p, account.prefs));
  const [qty, setQty] = useState(line?.qty || 1),
    [guest, setGuest] = useState(line?.guest || '');
  const fav = account.favourites.includes(p.id);
  return (
    <Dialog title={t(...p.name)} onClose={onClose}>
      <div className="detail-image">
        <Art product={p} />
      </div>
      <div className="detail-note">
        <p>{t(...p.notes)}</p>
        <IconButton
          icon={Heart}
          label={t('收藏商品', 'Save product')}
          aria-pressed={fav}
          onClick={() => toggleFav(p.id)}
        />
      </div>
      {fields(p, options).map((f) => (
        <fieldset className="options" key={f.key}>
          <legend>{t(f.zh, f.en)}</legend>
          <div className="chips">
            {f.choices.map((o) => (
              <button
                key={o.id}
                aria-pressed={options[f.key] === o.id}
                onClick={() => setOptions(configuration(p, { ...options, [f.key]: o.id }))}
              >
                {t(o.zh, o.en)}
                {o.extra ? ' +¥' + o.extra : ''}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {p.channel === 'cafe' && (
        <label className="moon-field">
          {t('分杯备注（选填）', 'Cup label (optional)')}
          <input
            maxLength="20"
            placeholder={t('例如，给小林', 'e.g. for Lin')}
            value={guest}
            onChange={(e) => setGuest(e.target.value)}
          />
        </label>
      )}
      <small className="price-source">
        {menuBoardPrice(p)
          ? t(
              '基础价参考 2026 年 9 月公开菜单价目牌。',
              'Base price from the September 2026 public menu board.',
            )
          : t('月黑客演示定价。', 'Moonhacker sample price.')}
      </small>
      <div className="sheet-buy">
        <div className="stepper">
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
            disabled={qty === 99}
            onClick={() => setQty(qty + 1)}
          />
        </div>
        <button className="primary" onClick={() => onSave(p, options, qty, guest.trim(), line)}>
          {line ? t('保存规格', 'Save changes') : t('加入购物车', 'Add to bag')} · ¥
          {unitPrice(p, options) * qty}
        </button>
      </div>
    </Dialog>
  );
}
export function LineSummary({ line, t }) {
  const p = byId[line.id];
  return (
    <span>
      <b>
        {t(...p.name)} ×{line.qty}
      </b>
      <small>
        {describe(p, line.options, t)}
        {line.guest ? ' · ' + line.guest : ''}
      </small>
    </span>
  );
}
