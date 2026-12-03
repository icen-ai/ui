import type { ComponentDoc } from './components';
import { iconHTML } from '../../../src/behaviors/icons';
import sampleCss from '../styles/card-preview.css?raw';

const icon = (name: string, size = 16) => iconHTML(name, { size });
const label = (zh: string, en: string) => `<span class="cs-zh">${zh}</span><span class="cs-en" lang="en">${en}</span>`;
const arrow = icon('arrow-right', 15);
const leaf = `<svg class="cs-gift-botanical" width="170" height="220" viewBox="0 0 170 220" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width=".8"><path d="M42 211C82 166 63 101 119 24M67 159c-7-27-25-31-31-48 26 3 39 21 31 48Zm8-29c-1-30 23-44 47-45-9 27-28 39-47 45Zm10-28C58 88 57 63 60 44c24 17 34 35 25 58Zm16-37c-2-26 18-40 40-45-3 25-19 39-40 45ZM67 175c30 2 44-14 57-35-31-3-49 11-57 35Z"/><path d="m67 159-24-38m32 9 37-36m-27 8L64 57m37 8 32-34m-66 144 44-27M91 202l28-12m-14 24 23-9"/><circle cx="125" cy="172" r="20" stroke-dasharray="1 3"/><circle cx="125" cy="172" r="16"/><path d="m118 171 5 5 9-10"/></g>
</svg>`;
const exhibitionArt = `<svg class="cs-exhibition-art" width="300" height="215" viewBox="0 0 300 215" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width=".65"><circle cx="224" cy="102" r="78"/><circle cx="224" cy="102" r="62"/><ellipse cx="224" cy="102" rx="37" ry="78" transform="rotate(30 224 102)"/><ellipse cx="224" cy="102" rx="37" ry="78" transform="rotate(-30 224 102)"/><path d="M120 102h180M224 8v188" stroke-dasharray="1 5"/><circle cx="224" cy="102" r="5" fill="currentColor"/><path d="M207 197h34m-17-7v14"/></g>
</svg>`;
const barcode = `<svg class="cs-receipt-barcode" width="210" height="34" viewBox="0 0 210 34" aria-hidden="true">${Array.from({ length: 52 }, (_, i) => `<rect x="${i * 4}" y="0" width="${i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1}" height="${i < 3 || i > 48 ? 34 : 29}" fill="currentColor"/>`).join('')}</svg>`;

export const CARD_DOC: ComponentDoc = {
  slug: 'card',
  name: '卡片',
  group: '数据展示',
  desc: '承载相关内容的卡片容器，可组合标题、正文、媒体和操作区。',
  demoLayout: 'stretch',
  detail: {
    features: [
      '**结构**：`icen-card-head`、`icen-card-body`、`icen-card-foot` 可按内容组合，不要求每张卡都有相同分区',
      '**表面**：默认、`--elevated`、`--outlined`、`--flat`、`--glass`；使用修饰类选择层次',
      '**交互**：`--interactive` 用于可操作卡片，`is-selected` 表示选中；具体操作由卡内按钮承载',
    ],
    notes: [
      'Preview 展示小票、礼品卡、AI 对话、展览票和用户资料五种组合。示例数据用于展示，不产生订单、核销或模型请求。',
      '卡片继续使用 `icen-card` 容器；票据轮廓、品牌配色与内容排版属于消费方样式，已包含在 Preview 代码中。',
    ],
  },
  demo: `<style>
${sampleCss}
</style>
<div class="icen-card-samples" data-icen-card-samples data-i18n-skip>
  <div class="cs-column">
    <figure class="cs-example">
      <article class="icen-card cs-receipt" aria-label="${'文具店小票 / Stationery receipt'}">
        <header class="icen-card-head cs-receipt-head">
          <span class="cs-stationery-mark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 28 28" fill="none"><path d="M6 22V6h16v16H6Zm5-16v16m6-12h2m-2 4h2m-2 4h2" stroke="currentColor" stroke-width="1.2"/><path d="M9 3h13v3" stroke="currentColor" stroke-width="1.2"/></svg></span>
          <h3 class="icen-card-title">${label('山间文具', 'Shanjian stationery')}</h3>
          <p class="cs-receipt-tagline">${label('日常里，值得留下的东西。', 'Good things for everyday life.')}</p>
          <div class="cs-receipt-reference"><span>No. 001208</span><time datetime="2026-12-03T14:28">2026.12.03 · 14:28</time></div>
        </header>
        <div class="icen-card-body cs-receipt-body">
          <table class="cs-receipt-items"><caption class="icen-sr-only">${label('商品明细', 'Order items')}</caption><thead><tr><th scope="col">${label('品名', 'Item')}</th><th scope="col">${label('数量', 'Qty')}</th><th scope="col">${label('金额', 'Amount')}</th></tr></thead><tbody>
            <tr><th scope="row">${label('方格手账本', 'Grid notebook')}<small>${label('苔绿 / A5', 'Moss / A5')}</small></th><td>1</td><td>68.00</td></tr>
            <tr><th scope="row">${label('黄铜书签', 'Brass bookmark')}<small>${label('一片叶子', 'A little leaf')}</small></th><td>1</td><td>32.00</td></tr>
            <tr><th scope="row">${label('纸胶带', 'Washi tape')}<small>${label('原野系列 / 2 卷', 'Field collection / 2 rolls')}</small></th><td>2</td><td>36.00</td></tr>
          </tbody></table>
          <div class="cs-receipt-totals"><p><span>${label('小计', 'Subtotal')}</span><span>¥136.00</span></p><p><span>${label('会员礼遇', 'Member saving')}</span><span>− ¥16.00</span></p></div>
          <div class="cs-receipt-paid"><span>${label('实付', 'Total paid')}<small>CNY</small></span><strong><small>¥</small>120<span>.00</span></strong></div>
          <p class="cs-receipt-payment">${icon('circle-check', 13)} ${label('支付完成', 'Payment complete')}<span>•••• 0826</span></p>
          <details class="cs-receipt-details"><summary>${label('交易详情', 'Transaction details')}${icon('chevron-down', 13)}</summary><dl><div><dt>${label('订单编号', 'Order number')}</dt><dd>SJ-20261203-001208</dd></div><div><dt>${label('收银台', 'Checkout')}</dt><dd>${label('山间 · 02', 'Shanjian · 02')}</dd></div></dl></details>
        </div>
        <footer class="cs-receipt-foot">${barcode}<span>0012 0826 1200</span><p>${label('谢谢你，让好物成为日常。', 'Thank you for making room for good things.')}</p></footer>
      </article>
      <figcaption>${label('一张小票', 'A little receipt')}<span>${label('纸面 / 明细 / 撕口', 'Paper / Details / Tear edge')}</span></figcaption>
    </figure>
    <figure class="cs-example">
      <article class="icen-card cs-ticket" data-icen-flavor-surface="off">
        <div class="cs-ticket-cover" data-icen-flavor-surface="cover">${exhibitionArt}<span class="cs-ticket-museum">${label('西岸艺术馆', 'Westbank gallery')}</span><h3 class="icen-card-title">${label('光的<br>形状。', 'The shape<br>of light.')}</h3><p class="cs-ticket-edition">The shape of light / 2026</p><div class="cs-ticket-cover-foot"><span>${label('当代艺术特展', 'A contemporary art exhibition')}</span><span>12.03 — 02.28</span></div></div>
        <div class="cs-ticket-admission" data-icen-flavor-surface="cover"><div><span>${label('参观日期', 'Your visit')}</span><strong>12.12 <small>${label('周六', 'Sat')}</small></strong></div><div><span>${label('入场时段', 'Entry time')}</span><strong>14:30<small> — 17:00</small></strong></div></div>
        <div class="cs-ticket-perforation" aria-hidden="true"></div>
        <footer class="icen-card-foot cs-ticket-stub" data-icen-flavor-surface="cover"><div><span>${label('入场凭证', 'Admit one')}</span><strong>024</strong></div><button type="button" class="cs-ticket-save" data-icen-card-save aria-pressed="false">${icon('star', 16)}<span>${label('收藏展览', 'Save exhibition')}</span></button></footer>
      </article>
      <figcaption>${label('周末的入场券', 'An invitation to the weekend')}<span>${label('封面 / 齿线 / 票根', 'Cover / Perforation / Stub')}</span></figcaption>
    </figure>
  </div>
  <div class="cs-column">
    <figure class="cs-example">
      <article class="icen-card cs-gift" data-icen-flavor-surface="off" data-icen-card-gift>
        <div class="cs-gift-face" data-icen-flavor-surface="cover" data-icen-gift-front>
          <div class="cs-gift-brand"><span>${label('森间选物', 'Among the trees')}</span><span class="cs-gift-type">Gift card</span></div>
          ${leaf}
          <h3 class="icen-card-title">${label('一份小小心意。', 'A little something,<br>just for you.')}</h3><p class="cs-gift-dedication">For the little things.</p>
          <div class="cs-gift-value"><span>¥</span><strong>500</strong><span>CNY</span></div>
          <div class="cs-gift-serial"><span>N° 0087 — 2026</span><span>${label('给值得庆祝的每一天', 'For days worth celebrating')}</span></div>
        </div>
        <div class="cs-gift-back" data-icen-flavor-surface="cover" data-icen-gift-back hidden><div class="cs-gift-brand"><span>${label('森间选物', 'Among the trees')}</span><span>${label('致：贝叶诗', 'To: Bayes')}</span></div><h3>${label('把喜欢的日常，<br>慢慢收集起来。', 'Make room for<br>the things you love.')}</h3><p>${label('一本一直想读的书，一只每天都会用的杯子。挑一件让自己开心的小东西吧。', 'A book you have been meaning to read. A cup to reach for every morning. Choose something that makes you smile.')}</p><div class="cs-gift-signature"><span>${label('送给贝叶诗', 'For Bayes')}</span><em>With love</em></div><span class="cs-gift-back-note">December, 2026</span></div>
        <footer class="cs-gift-foot" data-icen-flavor-surface="trim"><span>${label('礼赠示例', 'A sample gift')}</span><button type="button" data-icen-card-flip aria-expanded="false"><span>${label('写给你的话', 'A note for you')}</span>${icon('arrow-right', 14)}</button></footer>
      </article>
      <figcaption>${label('把心意装进卡片', 'A gift with a personal note')}<span>${label('压印 / 赠言 / 正反面', 'Imprint / Dedication / Two sides')}</span></figcaption>
    </figure>
    <figure class="cs-example">
      <article class="icen-card cs-ai" data-icen-flavor-surface="off" data-icen-card-ai>
        <header class="icen-card-head cs-ai-head"><img src="/brands/deepseek.svg" width="128" height="21" alt="DeepSeek"/><span class="cs-ai-state"><i></i>${label('示例对话', 'Sample conversation')}</span></header>
        <div class="icen-card-body cs-ai-body">
          <h3 class="icen-card-title">${label('把想法，想清楚。', 'A little more clarity.')}</h3><p class="cs-ai-intro">${label('从一个问题，走向更清晰的答案。', 'A thoughtful answer starts with a good question.')}</p>
          <div class="cs-ai-question"><span>${label('我的问题', 'Your question')}</span><p>${label('想去杭州待三天，帮我安排一份不赶路、能慢慢走的旅行计划。', 'Three days in Hangzhou. Help me plan a slower trip, with time to wander.')}</p></div>
          <div class="cs-ai-document" data-icen-flavor-surface="trim"><span class="cs-ai-document-icon">${icon('document', 20)}</span><div><strong>${label('杭州，慢慢走', 'Hangzhou, at your own pace')}</strong><span>${label('3 天 · 6 处停留 · 一份行程', '3 days · 6 stops · One itinerary')}</span></div><span class="cs-ai-document-type">MD</span></div>
          <div class="cs-ai-answer" id="card-ai-answer" hidden>
            <div class="cs-ai-answer-line"><span>01</span><p><strong>${label('沿着西湖，慢慢走', 'A walk beside West Lake')}</strong>${label('从北山街走到曲院风荷，把下午留给湖边。', 'North Hill Street to Quyuan Garden. Leave the afternoon for the lakeside.')}</p></div>
            <div class="cs-ai-answer-line"><span>02</span><p><strong>${label('山里的一天', 'A day in the hills')}</strong>${label('去九溪散步，在龙井村找一处坐坐。', 'Walk through Nine Creeks, then settle in for a while in Longjing village.')}</p></div>
            <div class="cs-ai-answer-line"><span>03</span><p><strong>${label('带一点日常回家', 'Take a little everyday life home')}</strong>${label('逛逛小河直街，沿运河散步后返程。', 'Explore Xiaohe Street and follow the canal before heading home.')}</p></div>
          </div>
          <button type="button" class="cs-ai-open" data-icen-card-answer aria-expanded="false" aria-controls="card-ai-answer"><span>${label('展开这份回答', 'Read the itinerary')}</span>${arrow}</button>
        </div>
        <footer class="icen-card-foot cs-ai-foot"><span>${icon('circle-check', 13)}${label('回答已完成', 'Answer complete')}</span><button type="button" class="cs-ai-copy" data-icen-card-copy aria-label="复制示例回答 / Copy sample answer">${icon('copy', 15)}<span>${label('复制', 'Copy')}</span></button></footer>
      </article>
      <figcaption>${label('一个认真回答的瞬间', 'A thoughtfully answered question')}<span>${label('品牌 / 对话 / 附件', 'Identity / Conversation / Document')}</span></figcaption>
    </figure>
    <figure class="cs-example">
      <article class="icen-card cs-user" data-icen-flavor-surface="off" aria-labelledby="card-user-name" data-icen-card-user>
        <div class="cs-user-cover" data-icen-flavor-surface="cover"><span>${label('独立创作者', 'Independent maker')}</span><svg width="300" height="90" viewBox="0 0 300 90" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width=".7"><path d="M120 90c0-50 55-85 120-85m-100 85c0-39 42-66 92-66m-72 66c0-27 29-47 64-47m-44 47c0-16 16-28 36-28"/><path d="M261 20v16m-8-8h16M96 49v10m-5-5h10"/><circle cx="277" cy="71" r="3"/></g></svg></div>
        <header class="icen-card-head cs-user-head"><div class="cs-user-avatar"><img src="/favicon.svg" width="43" height="43" alt="ICEN Logo" data-icen-card-avatar/><span role="img" aria-label="在线 / Online"></span></div><div class="cs-user-identity"><h3 class="icen-card-title" id="card-user-name">${label('贝叶诗', 'Bayes')}</h3><span>@bayes</span></div><span class="cs-user-member">${label('共创者', 'Creator')}</span></header>
        <div class="cs-user-tabs" role="tablist" aria-label="用户资料 / Profile"><button type="button" role="tab" id="card-user-about-tab" data-icen-user-tab="about" aria-selected="true" aria-controls="card-user-about">${label('关于', 'About')}</button><button type="button" role="tab" id="card-user-work-tab" data-icen-user-tab="work" aria-selected="false" aria-controls="card-user-work" tabindex="-1">${label('最近作品', 'Recent work')}</button></div>
        <div class="icen-card-body cs-user-body">
          <section id="card-user-about" role="tabpanel" aria-labelledby="card-user-about-tab"><p class="cs-user-bio">${label('做一些认真、好用，<br>也好看的东西。', 'Making thoughtful things<br>that feel good to use.')}</p><div class="cs-user-interests"><span>${label('设计', 'Design')}</span><span>${label('开源', 'Open source')}</span><span>AI</span></div></section>
          <section id="card-user-work" role="tabpanel" aria-labelledby="card-user-work-tab" hidden><a class="cs-user-project" href="/components/"><span class="cs-project-symbol">${icon('layers',18)}</span><span><strong>ICEN UI</strong><small>${label('开放的界面设计系统', 'An open interface design system')}</small></span>${icon('arrow-right',14)}</a><a class="cs-user-project" href="/demo/"><span class="cs-project-symbol">${icon('columns',18)}</span><span><strong>${label('日常小样', 'Everyday interfaces')}</strong><small>${label('把组件，放回生活里', 'Components, in context')}</small></span>${icon('arrow-up-right',14)}</a></section>
          <div class="cs-user-stats"><div><strong>12</strong><span>${label('作品', 'Projects')}</span></div><div><strong>128</strong><span>${label('收藏', 'Saved')}</span></div><div><strong data-icen-user-followers>1,024</strong><span>${label('关注者', 'Followers')}</span></div></div>
        </div>
        <footer class="icen-card-foot cs-user-foot"><button type="button" class="cs-user-follow" data-icen-user-follow aria-pressed="false">${icon('plus',14)}${icon('check',14)}<span>${label('关注贝叶诗', 'Follow Bayes')}</span></button><button type="button" class="cs-user-copy" data-icen-user-copy aria-label="复制用户资料 / Copy profile">${icon('copy',15)}<span>${label('名片', 'Profile')}</span></button></footer>
      </article>
      <figcaption>${label('认识贝叶诗', 'Meet Bayes')}<span>${label('身份 / 作品 / 关注', 'Profile / Work / Follow')}</span></figcaption>
    </figure>
  </div>
  <p class="cs-feedback" data-icen-card-feedback role="status" aria-live="polite"></p>
</div>`,
  usage: `<article class="icen-card icen-card--elevated">
  <header class="icen-card-head">
    <div>
      <h3 class="icen-card-title">一份小小心意</h3>
      <p class="icen-card-desc">给值得庆祝的每一天</p>
    </div>
  </header>
  <div class="icen-card-body">礼品卡内容与赠言</div>
  <footer class="icen-card-foot">
    <span class="icen-card-meta">赠予贝叶诗</span>
    <button type="button" class="icen-btn icen-btn-sm">查看赠言</button>
  </footer>
</article>
<!-- Preview 中的完整配色、纸面、票根与布局样式可展开代码查看。 -->`,
  script: `
const root = document.querySelector('[data-icen-card-samples]');
if (!root) return;
const controller = new AbortController();
const en = () => document.documentElement.lang.startsWith('en');
const say = (zh, english) => en() ? english : zh;
const feedback = root.querySelector('[data-icen-card-feedback]');
let flipped = false, expanded = false, saved = false, following = false, userTab = 'about';
function sync() {
  const flip = root.querySelector('[data-icen-card-flip]');
  flip.querySelector('span').textContent = flipped ? say('回到卡面', 'Back to the card') : say('写给你的话', 'A note for you');
  flip.setAttribute('aria-expanded', String(flipped));
  root.querySelector('[data-icen-gift-front]').hidden = flipped;
  root.querySelector('[data-icen-gift-back]').hidden = !flipped;
  const answer = root.querySelector('[data-icen-card-answer]');
  answer.querySelector('span').textContent = expanded ? say('收起回答', 'Close the itinerary') : say('展开这份回答', 'Read the itinerary');
  answer.setAttribute('aria-expanded', String(expanded));
  root.querySelector('#card-ai-answer').hidden = !expanded;
  const save = root.querySelector('[data-icen-card-save]');
  save.setAttribute('aria-pressed', String(saved));
  save.querySelector('span').textContent = saved ? say('已收藏', 'Saved') : say('收藏展览', 'Save exhibition');
  const follow = root.querySelector('[data-icen-user-follow]');
  follow.setAttribute('aria-pressed', String(following));
  follow.querySelector('span').textContent = following ? say('已关注', 'Following') : say('关注贝叶诗', 'Follow Bayes');
  root.querySelector('[data-icen-user-followers]').textContent = following ? '1,025' : '1,024';
  root.querySelectorAll('[data-icen-user-tab]').forEach(tab => {
    const selected = tab.dataset.icenUserTab === userTab;
    tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
  });
  root.querySelector('#card-user-about').hidden = userTab !== 'about';
  root.querySelector('#card-user-work').hidden = userTab !== 'work';
}
root.querySelector('.cs-user-tabs').addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault(); userTab = event.key === 'Home' ? 'about' : event.key === 'End' ? 'work' : userTab === 'about' ? 'work' : 'about';
  sync(); root.querySelector('[data-icen-user-tab="' + userTab + '"]').focus();
}, { signal: controller.signal });
root.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button || !root.contains(button)) return;
  if (button.hasAttribute('data-icen-card-flip')) { flipped = !flipped; sync(); }
  if (button.hasAttribute('data-icen-card-answer')) { expanded = !expanded; sync(); }
  if (button.hasAttribute('data-icen-user-tab')) { userTab = button.dataset.icenUserTab; sync(); }
  if (button.hasAttribute('data-icen-user-follow')) { following = !following; sync(); feedback.textContent = following ? say('已在本次预览中关注贝叶诗。', 'Following Bayes in this preview.') : say('已取消关注。', 'No longer following Bayes.'); }
  if (button.hasAttribute('data-icen-user-copy')) {
    try { await navigator.clipboard.writeText(say('贝叶诗 / @bayes\\n独立创作者 · 设计 / 开源 / AI', 'Bayes / @bayes\\nIndependent maker · Design / Open source / AI')); if (!controller.signal.aborted) feedback.textContent = say('贝叶诗的名片已复制。', 'Bayes’s profile copied.'); }
    catch { feedback.textContent = say('未能访问剪贴板。用户名称：贝叶诗，@bayes。', 'Clipboard unavailable. Profile: Bayes, @bayes.'); }
  }
  if (button.hasAttribute('data-icen-card-save')) { saved = !saved; sync(); feedback.textContent = saved ? say('展览已加入本次预览的收藏。', 'Exhibition saved in this preview.') : say('已取消收藏。', 'Exhibition removed from saved items.'); }
  if (button.hasAttribute('data-icen-card-copy')) {
    const content = en()
      ? 'Hangzhou, at your own pace\\nDay 1: North Hill Street to Quyuan Garden; an afternoon beside West Lake.\\nDay 2: Nine Creeks and Longjing village.\\nDay 3: Xiaohe Street and a walk beside the canal.'
      : '杭州，慢慢走\\n第一天：北山街到曲院风荷，把下午留给湖边。\\n第二天：九溪散步，在龙井村找一处坐坐。\\n第三天：小河直街，沿运河散步后返程。';
    try { await navigator.clipboard.writeText(content); if (!controller.signal.aborted) feedback.textContent = say('示例回答已复制。', 'Sample answer copied.'); }
    catch { expanded = true; sync(); feedback.textContent = say('未能访问剪贴板，可展开回答后选择文字复制。', 'Clipboard unavailable. Select and copy the expanded answer.'); }
  }
}, { signal: controller.signal });
const observer = new MutationObserver(sync);
observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
sync();
return () => { controller.abort(); observer.disconnect(); };
`,
};
