import React, { useState } from 'react';
import {
  Moon,
  ScanLine,
  Wallet,
  Heart,
  MapPin,
  SlidersHorizontal,
  Ticket,
  Star,
  Stamp,
  Gift,
} from 'lucide-react';
import { Dialog, useText } from '@shared/ui.jsx';
import { byId } from './menu';
import { ProductRow, Row } from './Shop';

export function Member({ a, show, go }) {
  const t = useText();
  return (
    <section className="page">
      <h2>{t('我的', 'My account')}</h2>
      <button
        className="member-cover"
        data-icen-flavor="leather"
        data-icen-flavor-surface="cover"
        onClick={() => show('member')}
      >
        <span>MOONHACKER CLUB</span>
        <Moon />
        <b>{t('贝叶诗的会员卡', 'Bayes’ club card')}</b>
        <small>
          MH · 000 087 <ScanLine size={16} />
        </small>
      </button>
      <div className="asset-grid">
        {[
          ['rewards', a.stars, '月星', 'Stars'],
          ['wallet', '¥' + a.balance, '礼卡余额', 'Balance'],
          ['wallet', a.vouchers, '礼券', 'Vouchers'],
        ].map(([id, v, z, e]) => (
          <button key={z} onClick={() => show(id)}>
            <b>{v}</b>
            <small>{t(z, e)}</small>
          </button>
        ))}
      </div>
      <Row icon={Heart} onClick={() => show('saved')} end={String(a.favourites.length)}>
        {t('我的收藏', 'Saved items')}
      </Row>
      <Row icon={SlidersHorizontal} onClick={() => show('prefs')}>
        {t('咖啡偏好', 'Drink preferences')}
      </Row>
      <Row icon={MapPin} onClick={() => show('address')}>
        {t('收货地址', 'Delivery address')}
      </Row>
      <Row icon={Stamp} onClick={() => show('passport')}>
        {t('咖啡护照', 'Tasting passport')}
      </Row>
      <Row icon={Gift} onClick={() => go('mall')}>
        {t('挑选礼卡与杯具', 'Shop gifts and drinkware')}
      </Row>
    </section>
  );
}
// Code 39 encodes the local demonstration member number, including start/stop guards.
const bars = { '*': 'nwnnwnwnn', 0: 'nnnwwnwnn', 8: 'wnnwnnwnn', 7: 'nnnwnnwwn' };
function MemberCode() {
  return (
    <div className="barcode" role="img" aria-label="000087">
      {Array.from('*000087*').flatMap((c, i) =>
        [...bars[c]].map((w, j) => (
          <i
            key={i + '-' + j}
            style={{
              width: w === 'w' ? 4 : 2,
              background: j % 2 ? 'transparent' : '#241b21',
              marginInlineEnd: j === 8 ? 2 : 0,
            }}
          />
        )),
      )}
    </div>
  );
}
export function MemberSheet({ type, a, edit, update, onClose, open, go, show }) {
  const t = useText(),
    [address, setAddress] = useState(a.address),
    [prefs, setPrefs] = useState(a.prefs);
  const titles = {
    member: ['我的会员码', 'Member code'],
    rewards: ['月星权益', 'Moon rewards'],
    wallet: ['我的卡包', 'My wallet'],
    saved: ['我的收藏', 'Saved items'],
    prefs: ['咖啡偏好', 'Drink preferences'],
    address: ['收货地址', 'Delivery address'],
    passport: ['咖啡护照', 'Tasting passport'],
  };
  const collected = a.orders
    .filter((o) => o.channel === 'cafe' && o.phase === 3)
    .flatMap((o) => o.lines)
    .filter((l) => byId[l.id].group !== 'food');
  const stamps = new Set(collected.filter((l) => byId[l.id].group === 'origin').map((l) => l.id));
  return (
    <Dialog title={t(...titles[type])} onClose={onClose}>
      <div className="member-sheet">
        {type === 'member' && (
          <>
            <div className="member-pass" data-icen-flavor="leather" data-icen-flavor-surface="cover">
              <Moon />
              <b>MOONHACKER CLUB</b>
              <p>{t('贝叶诗 · 月黑客会员', 'Bayes · Moonhacker member')}</p>
            </div>
            <MemberCode />
            <p className="center">{t('演示会员号', 'Demo member number')} · 000087</p>
            <Row icon={Star} onClick={() => show('rewards')} end={String(a.stars)}>
              {t('月星权益', 'Moon rewards')}
            </Row>
          </>
        )}
        {type === 'rewards' && (
          <>
            <div className="balance">
              <Star />
              <strong>{a.stars}</strong>
              <span>{t('颗可用月星', 'available moon stars')}</span>
            </div>
            <p>
              {t(
                '完成订单后，实付商品每满 ¥50 获 1 颗月星，礼卡支付每满 ¥40 获 1 颗。',
                'Completed orders earn one star per ¥50 in items, or per ¥40 with gift balance.',
              )}
            </p>
            <button
              className="primary"
              disabled={a.stars < 2}
              onClick={() =>
                update((v) =>
                  v.stars < 2
                    ? v
                    : {
                        ...v,
                        stars: v.stars - 2,
                        vouchers: v.vouchers + 1,
                        ledger: [{ id: crypto.randomUUID(), stars: -2 }, ...v.ledger],
                      },
                )
              }
            >
              {t('用 2 颗星兑换 ¥5 饮品券', 'Redeem 2 stars for a ¥5 voucher')}
            </button>
            <h3>{t('星星明细', 'Star activity')}</h3>
            {a.ledger.map((l) => (
              <div className="sum" key={l.id}>
                <span>
                  {l.ticket ? t('订单 ', 'Order ') + l.ticket : t('兑换饮品券', 'Voucher redemption')}
                </span>
                <b>
                  {l.stars > 0 ? '+' : ''}
                  {l.stars}
                </b>
              </div>
            ))}
            <div className="sum">
              <span>{t('入会赠星', 'Welcome stars')}</span>
              <b>+2</b>
            </div>
          </>
        )}
        {type === 'wallet' && (
          <>
            <div className="balance">
              <Wallet />
              <strong>¥{a.balance}</strong>
              <span>{t('可用礼卡余额', 'available gift balance')}</span>
            </div>
            <div className="voucher">
              <Ticket />
              <div>
                <b>{t('满 ¥25 减 ¥5 饮品券', '¥5 off ¥25 in drinks')}</b>
                <small>{t('在门店点单结算时使用', 'Apply at café checkout')}</small>
              </div>
              <strong>×{a.vouchers}</strong>
            </div>
            <button className="primary" onClick={() => open(byId.gift)}>
              {t('购买电子礼卡', 'Buy a gift card')}
            </button>
            {a.gifts.length > 0 && (
              <>
                <h3>{t('已赠出的礼物', 'Gifts sent')}</h3>
                {a.gifts.map((g, i) => (
                  <div className="sum" key={g.orderId + i}>
                    <span>
                      {t(...byId[g.id].name)} ×{g.qty} · {g.recipient}
                    </span>
                    <b>¥{g.value * g.qty}</b>
                  </div>
                ))}
              </>
            )}
          </>
        )}
        {type === 'saved' &&
          (a.favourites.length ? (
            a.favourites
              .filter((id) => byId[id])
              .map((id) => <ProductRow key={id} p={byId[id]} open={open} prefs={a.prefs} />)
          ) : (
            <div className="empty-state">
              <Heart />
              <p>
                {t(
                  '点商品详情里的爱心，喜欢的商品会出现在这里。',
                  'Tap a heart on any product to save it here.',
                )}
              </p>
            </div>
          ))}
        {type === 'address' && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              edit({ address: address.trim() });
              onClose();
            }}
          >
            <label className="moon-field">
              {t('送达地址', 'Delivery address')}
              <input required maxLength="120" value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <button className="primary" disabled={!address.trim()}>
              {t('保存地址', 'Save address')}
            </button>
          </form>
        )}
        {type === 'prefs' && (
          <>
            <p>{t('下次打开适用饮品时会自动选中。', 'Applied when you next open an eligible drink.')}</p>
            {[
              [
                'size',
                '杯型',
                'Cup size',
                [
                  ['tall', '中杯', 'Tall'],
                  ['grande', '大杯', 'Grande'],
                  ['venti', '超大杯', 'Venti'],
                ],
              ],
              [
                'temp',
                '温度',
                'Temperature',
                [
                  ['hot', '热饮', 'Hot'],
                  ['iced', '冰饮', 'Iced'],
                ],
              ],
              [
                'milk',
                '奶基底',
                'Milk',
                [
                  ['regular', '全脂奶', 'Whole milk'],
                  ['skim', '脱脂奶', 'Skim milk'],
                  ['oat', '燕麦奶', 'Oat milk'],
                ],
              ],
            ].map(([k, z, en, opts]) => (
              <fieldset className="options" key={k}>
                <legend>{t(z, en)}</legend>
                <div className="chips">
                  {opts.map(([v, zh, e]) => (
                    <button
                      key={v}
                      aria-pressed={prefs[k] === v}
                      onClick={() => setPrefs({ ...prefs, [k]: v })}
                    >
                      {t(zh, e)}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <button
              className="primary"
              onClick={() => {
                edit({ prefs });
                onClose();
              }}
            >
              {t('保存偏好', 'Save preferences')}
            </button>
          </>
        )}
        {type === 'passport' && (
          <>
            <div className="balance">
              <Stamp />
              <strong>{collected.reduce((sum, l) => sum + l.qty, 0)}</strong>
              <span>{t('杯已完成', 'cups collected')}</span>
            </div>
            <h3>
              {t('手冲产地印章', 'Pour-over stamps')} · {stamps.size}/3
            </h3>
            <div className="stamps">
              {['mist', 'dusk', 'forest'].map((id) => (
                <span key={id} data-stamped={stamps.has(id)}>
                  {t(...byId[id].name)}
                </span>
              ))}
            </div>
            <button className="secondary" onClick={() => go('orders')}>
              {t('查看订单', 'View orders')}
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}
