import React, { useState } from 'react';
import { ShoppingBag, Minus, Plus, Trash2, ReceiptText, RotateCcw, Check, ChevronRight } from 'lucide-react';
import { useText, IconButton, Dialog } from '@shared/ui.jsx';
import { Art, LineSummary } from './Shop';
import { byId, unitPrice } from './menu';
import { bag, bill, channelNames, phaseName, getStore, quoteError } from './account';
export function Basket({ a, channel, change, open, adjust, checkout, go }) {
  const t = useText(),
    summary = bill(a, channel, false);
  return (
    <section className="page">
      <h2>{t('购物车', 'Shopping bag')}</h2>
      <div className="chips">
        {Object.entries(channelNames).map(([id, n]) => (
          <button key={id} aria-pressed={channel === id} onClick={() => change(id)}>
            {t(...n)} {bag(a, id).reduce((s, l) => s + l.qty, 0) || ''}
          </button>
        ))}
      </div>
      {!summary.qty ? (
        <div className="empty-state">
          <ShoppingBag />
          <p>{t('这里还没有商品', 'This bag is empty')}</p>
          <button className="secondary" onClick={() => go(channel === 'cafe' ? 'menu' : 'mall')}>
            {t('去逛逛', 'Browse')}
          </button>
        </div>
      ) : (
        <>
          {summary.lines.map((l) => (
            <article className="bag-line" key={l.key}>
              <button className="bag-edit" onClick={() => open(byId[l.id], l)}>
                <Art product={byId[l.id]} />
                <LineSummary line={l} t={t} />
              </button>
              <div className="line-foot">
                <strong>¥{unitPrice(byId[l.id], l.options) * l.qty}</strong>
                <div className="stepper">
                  <IconButton icon={Minus} label={t('减少', 'Decrease')} onClick={() => adjust(l.key, -1)} />
                  <b>{l.qty}</b>
                  <IconButton
                    icon={Plus}
                    label={t('增加', 'Increase')}
                    disabled={l.qty >= 99}
                    onClick={() => adjust(l.key, 1)}
                  />
                </div>
                <IconButton
                  icon={Trash2}
                  label={t('移除商品', 'Remove item')}
                  onClick={() => adjust(l.key, -l.qty)}
                />
              </div>
            </article>
          ))}
          <div className="sum">
            <span>{t('商品小计', 'Subtotal')}</span>
            <b>¥{summary.subtotal}</b>
          </div>
          <button className="primary wide" onClick={checkout}>
            {t('去结算', 'Checkout')} · {summary.qty}
          </button>
        </>
      )}
    </section>
  );
}
export function Checkout({ a, channel, edit, onClose, submit }) {
  const t = useText();
  const [voucher, setVoucher] = useState(false),
    [payment, pay] = useState('demo'),
    [give, setGive] = useState(false),
    [recipient, who] = useState(''),
    [message, note] = useState(''),
    [error, setError] = useState(null);
  const b = bill(a, channel, voucher),
    choice = { payment, voucher, ...(give ? { recipient, message } : {}) };
  const ship = channel === 'parcel' || (channel === 'cafe' && a.delivery === 'delivery');
  return (
    <Dialog title={t('确认订单', 'Review order')} onClose={onClose}>
      <form
        className="checkout"
        onSubmit={(e) => {
          e.preventDefault();
          const issue = quoteError(a, channel, choice);
          if (issue) setError(issue);
          else submit(choice);
        }}
      >
        {channel === 'cafe' && (
          <div className="chips">
            {[
              ['pickup', '门店自提', 'Pickup'],
              ['delivery', '外送到家', 'Delivery'],
            ].map(([v, z, en]) => (
              <button
                type="button"
                key={v}
                aria-pressed={a.delivery === v}
                onClick={() => edit({ delivery: v })}
              >
                {t(z, en)}
              </button>
            ))}
          </div>
        )}
        {ship ? (
          <label className="moon-field">
            {t('送达地址', 'Delivery address')}
            <input
              required
              maxLength="120"
              value={a.address}
              onChange={(e) => edit({ address: e.target.value })}
              placeholder={t('街道、门牌和房间号', 'Street and apartment')}
            />
          </label>
        ) : channel === 'cafe' ? (
          <p>
            {t(...getStore(a.store).name)} · {getStore(a.store).minutes} {t('分钟后可取', 'min to pickup')}
          </p>
        ) : (
          <div className="chips">
            <button type="button" aria-pressed={!give} onClick={() => setGive(false)}>
              {t('存入我的卡包', 'Add to my wallet')}
            </button>
            <button type="button" aria-pressed={give} onClick={() => setGive(true)}>
              {t('赠送礼物', 'Give as a gift')}
            </button>
          </div>
        )}
        {give && (
          <>
            <label className="moon-field">
              {t('收礼人昵称', 'Recipient')}
              <input required maxLength="32" value={recipient} onChange={(e) => who(e.target.value)} />
            </label>
            <label className="moon-field">
              {t('祝福语', 'Gift message')}
              <input maxLength="100" value={message} onChange={(e) => note(e.target.value)} />
            </label>
          </>
        )}
        {b.lines.map((l) => (
          <div className="bill-line" key={l.key}>
            <LineSummary line={l} t={t} />
            <b>¥{unitPrice(byId[l.id], l.options) * l.qty}</b>
          </div>
        ))}
        {channel === 'cafe' && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={voucher && b.eligible}
              disabled={!b.eligible}
              onChange={(e) => setVoucher(e.target.checked)}
            />
            {t('使用满 25 减 5 饮品券', 'Use ¥5 off ¥25 in drinks')} · {a.vouchers} {t('张', 'left')}
          </label>
        )}
        <label className="moon-field">
          {t('支付方式', 'Payment method')}
          <select value={payment} onChange={(e) => pay(e.target.value)}>
            <option value="demo">{t('模拟支付', 'Demo payment')}</option>
            {channel !== 'digital' && (
              <option value="wallet">
                {t('礼卡余额', 'Gift balance')} ¥{a.balance}
              </option>
            )}
          </select>
        </label>
        <div className="sum">
          <span>{t('配送费', 'Delivery fee')}</span>
          <b>¥{b.fee}</b>
        </div>
        {b.discount > 0 && (
          <div className="sum">
            <span>{t('礼券抵扣', 'Voucher')}</span>
            <b>−¥{b.discount}</b>
          </div>
        )}
        <small className="muted">
          {t('演示订单，金额为人民币，无实际扣款。', 'Demo order in CNY. No real charge.')}
        </small>
        {error && <p role="alert">{t(...error)}</p>}
        <button className="primary wide" type="submit">
          {t('确认下单', 'Place order')} · ¥{b.total}
        </button>
      </form>
    </Dialog>
  );
}
export function Orders({ a, onOrder, again, go }) {
  const t = useText(),
    [filter, setFilter] = useState('all');
  const orders = a.orders.filter(
    (o) => filter === 'all' || (filter === 'active' ? o.phase >= 0 && o.phase < 3 : o.channel === filter),
  );
  return (
    <section className="page">
      <h2>{t('我的订单', 'My orders')}</h2>
      <div className="chips scroll-chips">
        {[
          ['all', '全部', 'All'],
          ['active', '进行中', 'Active'],
          ['cafe', '门店', 'Café'],
          ['parcel', '商城', 'Shop'],
          ['digital', '礼品', 'Gifts'],
        ].map(([k, z, e]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {t(z, e)}
          </button>
        ))}
      </div>
      {!orders.length && (
        <div className="empty-state">
          <ReceiptText />
          <p>{t('暂无此类订单', 'No orders here yet')}</p>
          <button className="secondary" onClick={() => go('menu')}>
            {t('去点单', 'Browse menu')}
          </button>
        </div>
      )}
      {orders.map((o) => (
        <article className="receipt" key={o.id} data-icen-flavor-surface="trim">
          <div className="receipt-top">
            <span>
              {t(...channelNames[o.channel])} / {o.ticket}
            </span>
            <b>{phaseName(o, t)}</b>
          </div>
          <button className="order-open" onClick={() => onOrder(o.id)}>
            <Art product={byId[o.lines[0].id]} />
            <span>
              <b>{o.lines.map((l) => t(...byId[l.id].name) + ' ×' + l.qty).join('、')}</b>
              <small>
                {new Date(o.date).toLocaleDateString(t('zh-CN', 'en-US'))} · ¥{o.total}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
          <div className="actions">
            <button className="secondary" onClick={() => onOrder(o.id)}>
              {t('订单详情', 'Order details')}
            </button>
            <button className="secondary" onClick={() => again(o)}>
              <RotateCcw size={13} />
              {t('再来一单', 'Order again')}
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
export function Receipt({ o, onClose, advance, cancel, invoice, claim }) {
  const t = useText(),
    [confirm, setConfirm] = useState(false),
    [form, setForm] = useState(false),
    [title, setTitle] = useState('');
  return (
    <Dialog title={t('订单 ', 'Order ') + o.ticket} onClose={onClose}>
      <div className="checkout">
        <div className="receipt-top">
          <span>{t(...channelNames[o.channel])}</span>
          <b>{phaseName(o, t)}</b>
        </div>
        {o.channel === 'cafe' && o.delivery === 'pickup' && o.phase >= 0 ? (
          <div className="pickup-number">
            <small>{t('取餐号', 'Pickup number')}</small>
            <b>M{o.ticket}</b>
            <span>{t(...getStore(o.store).name)}</span>
          </div>
        ) : (
          <p>
            {o.channel === 'digital'
              ? o.recipient
                ? t('赠予 ', 'For ') + o.recipient
                : t('已存入我的卡包', 'Added to your wallet')
              : o.address}
          </p>
        )}
        {o.message && <p>{o.message}</p>}
        {o.channel === 'digital' && o.recipient && !o.claimed && (
          <button className="secondary" onClick={() => claim(o.id)}>
            {t('模拟收礼人领取至本机卡包', 'Simulate claim into this wallet')}
          </button>
        )}
        {o.lines.map((l) => (
          <div className="bill-line" key={l.key}>
            <LineSummary line={l} t={t} />
            <strong>¥{l.price * l.qty}</strong>
          </div>
        ))}
        <div className="sum">
          <span>{t('商品小计', 'Subtotal')}</span>¥{o.subtotal}
        </div>
        <div className="sum">
          <span>{t('配送费', 'Delivery fee')}</span>¥{o.fee}
        </div>
        {o.discount > 0 && (
          <div className="sum">
            <span>{t('礼券抵扣', 'Voucher')}</span>−¥{o.discount}
          </div>
        )}
        <div className="sum">
          <b>{t('订单合计', 'Order total')}</b>
          <strong>¥{o.total}</strong>
        </div>
        {o.channel !== 'digital' && o.phase >= 0 && (
          <ol className="progress-steps">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} data-active={i <= o.phase}>
                <i>{i <= o.phase && <Check size={10} />}</i>
                {phaseName({ ...o, phase: i }, t)}
              </li>
            ))}
          </ol>
        )}
        {o.phase >= 0 && o.phase < 3 && (
          <button className="primary" onClick={() => advance(o.id)}>
            {o.phase === 2
              ? o.delivery === 'pickup'
                ? t('确认取餐', 'Collect order')
                : t('确认收货', 'Confirm delivery')
              : t('模拟商家更新进度', 'Simulate merchant update')}
          </button>
        )}
        {o.phase === 0 &&
          (confirm ? (
            <div className="actions">
              <button className="secondary" onClick={() => cancel(o.id)}>
                {t('确认取消订单', 'Confirm cancellation')}
              </button>
              <button className="secondary" onClick={() => setConfirm(false)}>
                {t('保留订单', 'Keep order')}
              </button>
            </div>
          ) : (
            <button className="text-btn" onClick={() => setConfirm(true)}>
              {t('取消订单', 'Cancel order')}
            </button>
          ))}
        {o.phase === 3 &&
          o.channel !== 'digital' &&
          (o.invoice ? (
            <p>
              {t('电子票据抬头', 'Receipt issued to')} · {o.invoice}
            </p>
          ) : form ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (title.trim()) invoice(o.id, title.trim());
              }}
            >
              <label className="moon-field">
                {t('票据抬头', 'Receipt name')}
                <input required maxLength="60" value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <button className="secondary">{t('生成演示票据', 'Issue demo receipt')}</button>
            </form>
          ) : (
            <button className="secondary" onClick={() => setForm(true)}>
              {t('申请电子票据', 'Request receipt')}
            </button>
          ))}
      </div>
    </Dialog>
  );
}
