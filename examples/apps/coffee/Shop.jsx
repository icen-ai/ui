import React, { useState, useRef } from 'react';
import { Heart, Plus, Minus, Ticket, ArrowUpRight, Star, ChevronRight, Search, Moon, X } from 'lucide-react';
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
const pictures = import.meta.glob('./assets/*.webp', { eager: true, import: 'default' });
export function Art({ product: p, loading = 'lazy' }) {
  if (p.channel === 'digital')
    return (
      <span aria-hidden="true" className={'gift-art ' + p.id}>
        {p.id === 'gift' ? <Moon /> : <Ticket />}
        <i>MOONHACKER</i>
      </span>
    );
  return <img src={pictures['./assets/' + p.image + '.webp']} alt="" loading={loading} />;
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
export function ProductRow({ p, open, prefs, loading }) {
  const t = useText();
  const options = standard(p, prefs);
  const size = fields(p, options)
    .find((field) => field.key === 'size')
    ?.choices.find((choice) => choice.id === options.size);
  return (
    <button className="product-row" onClick={() => open(p)}>
      <Art product={p} loading={loading} />
      <span className="product-copy">
        <b>{t(...p.name)}</b>
        <small>{t(...p.notes)}</small>
        <span className="product-price">
          <strong>¥{unitPrice(p, options)}</strong>
          {size && p.channel === 'cafe' && <em>{t(size.zh, size.en)}</em>}
        </span>
      </span>
      <span className="add-dot" aria-hidden="true">
        <Plus size={15} strokeWidth={2.1} />
      </span>
    </button>
  );
}
export function Home({ account, open, go, mode, show }) {
  const t = useText();
  return (
    <div className="home-content">
      <div className="home-member">
        <button onClick={() => show('member')}>
          <small>MOONHACKER CLUB</small>
          <b>{t('你好，贝叶诗', 'Hello, Bayes')}</b>
        </button>
        <button className="member-points" onClick={() => show('rewards')}>
          <Star size={15} fill="currentColor" /> {account.stars} {t('颗月星', 'stars')}{' '}
          <ChevronRight size={13} />
        </button>
      </div>
      <div className="home-body">
        <div className="service-tray">
          {[
            ['pickup', '到店自提', 'Pick up', () => mode('pickup')],
            ['delivery', '外送到家', 'Delivery', () => mode('delivery')],
            ['shop', '生活商城', 'Coffee shop', () => go('mall')],
          ].map(([id, zh, en, action]) => (
            <button key={id} onClick={action}>
              <img src={pictures['./assets/service-' + id + '.webp']} alt="" />
              <b>{t(zh, en)}</b>
            </button>
          ))}
        </div>
        <button className="moon-hero" onClick={() => open(byId.flat)}>
          <span className="hero-series" lang="en">
            Flat White
          </span>
          <span className="hero-name">{t('馥芮白', 'Ristretto & milk')}</span>
          <span className="hero-note">{t('精萃浓缩 · 绵密微奶泡', 'Ristretto with silky microfoam')}</span>
          <span className="hero-link">
            {t('定制这一杯', 'Choose your cup')} <ChevronRight size={13} />
          </span>
        </button>
        <div className="section-label">
          <h2>{t('人气菜单', 'Café favourites')}</h2>
          <button onClick={() => go('menu')}>
            {t('全部菜单', 'Full menu')} <ChevronRight size={14} />
          </button>
        </div>
        <div className="picks">
          {['latte', 'berry', 'croissant'].map((id) => (
            <button key={id} onClick={() => open(byId[id])}>
              <Art product={byId[id]} loading="eager" />
              <b>{t(...byId[id].name)}</b>
              <small>¥{unitPrice(byId[id], standard(byId[id], account.prefs))}</small>
            </button>
          ))}
        </div>
        <button className="home-vouchers" onClick={() => show('wallet')}>
          <Ticket size={21} />
          <span>
            <b>{t('我的礼券', 'My vouchers')}</b>
            <small>{t('查看卡包与使用条件', 'Open wallet and view terms')}</small>
          </span>
          <strong>
            {account.vouchers} <small>{t('张', 'available')}</small>
          </strong>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
export function Catalogue({ mall, selection, select, account, open }) {
  const t = useText();
  const grid = useRef(null);
  const { group, search } = selection;
  const cats = mall ? shopGroups : drinkGroups;
  const q = search.toLowerCase().trim();
  const shown = products.filter(
    (p) =>
      cats.includes(p.group) &&
      (q
        ? [...p.name, ...p.notes, ...groups[p.group]].join(' ').toLowerCase().includes(q)
        : p.group === group),
  );
  function chooseGroup(k) {
    const main = grid.current?.closest('main');
    if (main && grid.current.getBoundingClientRect().top < main.getBoundingClientRect().top) {
      main.scrollTop += grid.current.getBoundingClientRect().top - main.getBoundingClientRect().top;
    }
    select({ group: k, search: '' });
  }
  return (
    <div className={'catalogue ' + (mall ? 'shop-catalogue' : 'cafe-catalogue')}>
      {!mall && <h1 className="screen-reader-title">{t('门店菜单', 'Café menu')}</h1>}
      {mall && <h2>{t('生活商城', 'Coffee shop')}</h2>}
      <div className="moon-search">
        <Search size={16} />
        <input
          type="search"
          aria-label={t('搜索商品', 'Search products')}
          placeholder={
            mall
              ? t('搜索杯具、咖啡豆、礼卡', 'Find drinkware, beans, gifts')
              : t('搜索饮品、风味或轻食', 'Find a drink, flavour or pastry')
          }
          value={search}
          onChange={(e) => select({ search: e.target.value })}
        />
        {search && (
          <button
            type="button"
            aria-label={t('清空搜索', 'Clear search')}
            onClick={() => select({ search: '' })}
          >
            <X size={15} />
          </button>
        )}
      </div>
      {!q &&
        (mall ? (
          <button className="shop-feature" onClick={() => open(byId.mug)}>
            <span>
              <small lang="en">Moonhacker Objects</small>
              <b>{t('月沿陶瓷杯', 'Lunar ceramic mug')}</b>
              <em>320 mL · ¥128</em>
            </span>
          </button>
        ) : (
          <button className="menu-feature" onClick={() => open(byId.berry)}>
            <span lang="en">Blackcurrant</span>
            <b>{t('冰摇红莓黑加仑茶', 'Shaken berry tea')}</b>
            <small>
              {t('选择规格', 'Choose size')} <ArrowUpRight size={12} />
            </small>
          </button>
        ))}
      <div className="menu-grid" ref={grid}>
        <div className="category-list" role="group" aria-label={t('商品分类', 'Categories')}>
          {cats.map((k) => (
            <button key={k} aria-pressed={!q && k === group} onClick={() => chooseGroup(k)}>
              {t(...groups[k])}
            </button>
          ))}
        </div>
        <section className="menu-results">
          <div className="category-heading">
            <h3>{q ? t('搜索结果', 'Results') : t(...groups[group])}</h3>
            <small>
              {shown.length} {t('款', 'items')}
            </small>
          </div>
          <div className="product-list">
            {shown.map((p, index) => (
              <ProductRow
                key={p.id}
                p={p}
                open={open}
                prefs={account.prefs}
                loading={index < 4 ? 'eager' : 'lazy'}
              />
            ))}
          </div>
          {!shown.length && (
            <p className="no-matches">
              {t('没有找到商品，试试其他关键词。', 'No matches. Try another word.')}
            </p>
          )}
        </section>
      </div>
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
      <div className="detail-image" data-product={p.id}>
        <div className="detail-caption">
          <small>{t(...groups[p.group])}</small>
          <b>{t(p.name[1], p.name[0])}</b>
        </div>
        {!['flat', 'berry', 'mug'].includes(p.id) && <Art product={p} loading="eager" />}
      </div>
      <div className="detail-note">
        <span>
          <b>¥{unitPrice(p, options)}</b>
          <small>{t(...p.notes)}</small>
        </span>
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
