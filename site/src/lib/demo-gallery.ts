import { initMaterialDemos } from './demo-materials';
import { renderChart, type ChartHandle, type ChartSpec } from '../../../src/behaviors/charts';

/** These examples deliberately use local fixture data. Nothing leaves the browser. */
export function initDemoGallery(): () => void {
  const root = document.querySelector<HTMLElement>('[data-demo-gallery]');
  if (!root || root.dataset.ready) return () => {};
  root.dataset.ready = 'true';
  const ac = new AbortController();
  const { signal } = ac;
  const q = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = <T extends HTMLElement = HTMLElement>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
  const en = () => document.documentElement.lang.startsWith('en');
  const t = (zh: string, english: string) => en() ? english : zh;
  const text = (selector: string, value: string) => { q(selector).textContent = value; };
  const pressed = (selector: string, attr: string, value: string) => all(selector).forEach(el => el.setAttribute('aria-pressed', String(el.getAttribute(attr) === value)));
  const read = (key: string) => { try { return localStorage.getItem(`icen.demo.${key}`); } catch { return null; } };
  const write = (key: string, value: string) => { try { localStorage.setItem(`icen.demo.${key}`, value); return true; } catch { return false; } };
  const materials = initMaterialDemos(root, signal);
  const tabs = all<HTMLButtonElement>('[data-demo-tab]');
  const demoIds = tabs.map(tab => tab.dataset.demoTab!);
  function selectDemo(id: string, updateUrl = true) {
    if (!demoIds.includes(id)) id = 'pulse';
    tabs.forEach(el => {
      const active = el.dataset.demoTab === id;
      el.setAttribute('aria-selected', String(active));
      el.tabIndex = active ? 0 : -1;
    });
    all('[data-demo-panel]').forEach(el => { el.hidden = el.dataset.demoPanel !== id; });
    if (updateUrl) { const url = new URL(location.href); url.searchParams.set('demo', id); history.replaceState(history.state, '', url); }
    if (id !== 'metronome') materials.stopMetronome();
    if (id === 'pulse') updateCharts();
  }
  q('[role="tablist"]').addEventListener('keydown', event => {
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const direction = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
    const count = tabs.length;
    const keys: Record<string, number> = { ArrowRight: (index + count + direction) % count, ArrowLeft: (index + count - direction) % count, Home: 0, End: count - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    selectDemo(demoIds[keys[event.key]]);
    q(`[data-demo-tab="${demoIds[keys[event.key]]}"]`).focus();
  }, { signal });
  window.addEventListener('popstate', () => selectDemo(new URL(location.href).searchParams.get('demo') ?? 'pulse', false), { signal });

  // Pulse: range and metric controls share the same deterministic fixture.
  let range = 30;
  let metric = 0;
  const pulseValues = Array.from({ length: 90 }, (_, i) => i % 11 === 0 ? 0 : Number((24 + Math.abs(Math.sin(i * .17)) * 43 + Math.sin(i * .73) * 14 + Math.cos(i * 1.7) * 8).toFixed(1)));
  pulseValues[85] = 108.4;
  const chartHandles = new Map<string, ChartHandle>();
  const getData = () => pulseValues.slice(-range);
  function updateCharts() {
    const values = getData();
    const dates = values.map((_, i) => new Date(Date.UTC(2026, 9, 31 - values.length + i)).toISOString().slice(5, 10).replace('-', '/'));
    let cumulative = 0;
    const specs: Record<string, ChartSpec> = {
      overview: { type: 'line', labels: dates, values, legend: false, fill: false, a11y: { table: true } },
      cumulative: { type: 'line', labels: dates, values: values.map(v => Number((cumulative += v).toFixed(1))), fill: true, legend: false, a11y: { table: true } },
      time: { type: 'line', labels: dates, series: [{ name: t('交互活跃', 'Active time'), values: values.map(v => Math.round(v / 3)), tone: 'accent' }, { name: t('深度专注', 'Deep focus'), values: values.map((v, i) => i % 3 ? Math.round(v * 1.8) : 0), tone: 'warning' }], a11y: { table: true }, format: { unit: 'min' } },
    };
    for (const [key, spec] of Object.entries(specs)) {
      const el = q(`[data-pulse-chart="${key}"]`);
      if (el.closest('[hidden]')) continue;
      el.classList.add('icen-chart');
      const handle = chartHandles.get(key);
      if (handle) handle.update(spec); else chartHandles.set(key, renderChart(el, spec));
    }
    text('[data-pulse-total]', values.reduce((a,b) => a+b,0).toLocaleString(en()?'en-US':'zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    text('[data-pulse-active]', `${values.filter(v=>v>0).length} / ${range}`);
    q('[data-pulse-active-ring]').setAttribute('stroke-dasharray', `${values.filter(v=>v>0).length / range * 113.1} 113.1`);
    const body = q('[data-pulse-data]'); body.replaceChildren();
    values.forEach((v,i) => { const row = document.createElement('tr'); [dates[i], String(v)].forEach(value => { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }); body.append(row); });
  }
  function pulseView(view: string) {
    pressed('[data-pulse-view]', 'data-pulse-view', view);
    all('[data-pulse-section]').forEach(el => { el.hidden = el.dataset.pulseSection !== view; });
    updateCharts();
  }
  function selectDay(date: string, score: number) {
    text('[data-daily-date]', date);
    text('[data-daily-score]', score.toFixed(1));
    pulseView('daily');
  }
  q('[data-pulse-heatmap]').addEventListener('keydown', event => {
    const days = all<HTMLButtonElement>('[data-heat-day]');
    const index = days.indexOf(event.target as HTMLButtonElement);
    const step: Record<string,number> = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 };
    if (index < 0 || !(event.key in step)) return;
    event.preventDefault();
    const next = days[Math.max(0, Math.min(days.length-1, index+step[event.key]))];
    days[index].tabIndex = -1; next.tabIndex = 0; next.focus();
  }, { signal });
  let remaining = 25 * 60;
  let focusEnd = 0;
  let completed = 0;
  function updateFocus() {
    if (focusEnd) {
      remaining = Math.max(0, Math.ceil((focusEnd - Date.now()) / 1000));
      if (!remaining) { completed = Math.min(8, completed+1); focusEnd = 0; remaining = 25*60; text('[data-focus-status]', t('一段专注完成。休息一下吧。', 'One session complete. Take a little break.')); }
    }
    text('[data-focus-time]', `${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`);
    text('[data-focus-toggle]', focusEnd ? t('暂停', 'Pause') : remaining < 1500 ? t('继续专注', 'Resume') : t('开始专注', 'Start focus'));
    q('[data-focus-toggle]').setAttribute('aria-pressed', String(Boolean(focusEnd)));
    text('[data-focus-count]', `${completed} / 8`);
    q('.pulse-tomatoes').setAttribute('aria-valuenow', String(completed));
    all('[data-focus-dot]').forEach((el,i) => el.classList.toggle('is-complete', i<completed));
  }
  const focusTimer = window.setInterval(() => { if (focusEnd) updateFocus(); }, 1000);

  // Tempo: completion, category counts, new tasks and undo use one state model.
  type Task = { id: number; zh: string; en: string; group: string; done: boolean; active?: boolean };
  let tasks: Task[] = [
    { id: 1, zh: '给个人网站写一段新的开场白', en: 'Write a new introduction for my site', group: 'today', done: false, active: true },
    { id: 2, zh: '读完《看不见的城市》这一章', en: 'Finish a chapter of Invisible Cities', group: 'today', done: false },
    { id: 3, zh: '整理这周收集的设计灵感', en: 'Gather this week’s design inspiration', group: 'today', done: true },
    { id: 4, zh: '去河边走一走，带上相机', en: 'Take my camera for a walk by the river', group: 'next', done: false },
    { id: 5, zh: '一个关于咖啡的小点子', en: 'A small idea about coffee', group: 'inbox', done: false },
  ];
  let taskFilter = 'today';
  let taskUndo: Task[] | null = null;
  const taskNames: Record<string,[string,string]> = { today: ['今天','Today'], inbox: ['收集箱','Inbox'], next: ['接下来','Upcoming'], done: ['已完成','Completed'] };
  function renderTasks() {
    const counts: Record<string,number> = { today: tasks.filter(x=>x.group==='today'&&!x.done).length, active: tasks.filter(x=>x.active&&!x.done).length, inbox: tasks.filter(x=>x.group==='inbox'&&!x.done).length, next: tasks.filter(x=>x.group==='next'&&!x.done).length, done: tasks.filter(x=>x.done).length };
    all('[data-task-stat]').forEach(el=>{el.textContent=String(counts[el.dataset.taskStat!]);});
    all('[data-task-count]').forEach(el=>{el.textContent=String(counts[el.dataset.taskCount!]);});
    pressed('[data-task-filter]','data-task-filter',taskFilter);
    text('[data-task-title]', t(...taskNames[taskFilter]));
    const visible = tasks.filter(x=>taskFilter==='done'?x.done:x.group===taskFilter);
    const list=q('[data-task-list]'); list.replaceChildren();
    for (const task of visible) {
      const row=document.createElement('div'); row.className=`tempo-task${task.done?' is-done':''}`;
      const checkbox=document.createElement('input'); checkbox.type='checkbox'; checkbox.checked=task.done; checkbox.id=`demo-task-${task.id}`; checkbox.dataset.taskId=String(task.id);
      const label=document.createElement('label'); label.htmlFor=checkbox.id; label.textContent=t(task.zh,task.en);
      const tag=document.createElement('small'); tag.textContent=task.done?t('完成','Done'):task.active?t('进行中','In progress'):t(...taskNames[task.group]);
      row.append(checkbox,label,tag);list.append(row);
    }
    q('[data-task-empty]').hidden=visible.length>0;
    q<HTMLButtonElement>('[data-task-undo]').disabled=!taskUndo;
  }
  q('[data-task-list]').addEventListener('change',event=>{
    const input=event.target as HTMLInputElement;
    const task=tasks.find(x=>x.id===Number(input.dataset.taskId));if(!task)return;
    taskUndo=tasks.map(x=>({...x}));task.done=input.checked;renderTasks();
    text('[data-task-status]',task.done?t('又完成一件，做得不错。','Another small thing done. Nicely done.'):t('任务已重新打开。','Task reopened.'));
  },{signal});
  q<HTMLFormElement>('[data-task-form]').addEventListener('submit',event=>{
    event.preventDefault();const input=q<HTMLInputElement>('#demo-task-input');const value=input.value.trim();if(!value)return;
    taskUndo=tasks.map(x=>({...x}));tasks.push({id:Date.now(),zh:value,en:value,group:taskFilter==='done'?'today':taskFilter,done:false});
    if(taskFilter==='done')taskFilter='today'; input.value='';q('[data-task-form]').hidden=true;renderTasks();
    text('[data-task-status]',t('新的小目标，已经收好。','Your next small goal is on the list.'));q<HTMLButtonElement>('[data-task-add]').focus();
  },{signal});

  // Writing room: a real calendar and a local note; storage failures stay visible.
  let calendarYear=2026,calendarMonth=10,selectedDate='2026-11-10';
  function renderCalendar() {
    text('[data-calendar-title]',new Intl.DateTimeFormat(en()?'en-US':'zh-CN',{year:'numeric',month:'long'}).format(new Date(calendarYear,calendarMonth,1)));
    const days=q('[data-calendar-days]');days.replaceChildren();
    const offset=(new Date(calendarYear,calendarMonth,1).getDay()+6)%7;
    for(let i=0;i<offset;i++)days.append(document.createElement('span'));
    for(let d=1;d<=new Date(calendarYear,calendarMonth+1,0).getDate();d++) {
      const date=`${calendarYear}-${String(calendarMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const button=document.createElement('button');button.type='button';button.textContent=String(d);button.dataset.calendarDate=date;button.setAttribute('aria-label',date);button.setAttribute('aria-pressed',String(date===selectedDate));days.append(button);
    }
    text('[data-calendar-note]',selectedDate);
  }
  const journal=q<HTMLTextAreaElement>('#demo-journal');
  const journalDrafts=new Map<string,string>();
  function openJournal(date:string){journalDrafts.set(selectedDate,journal.value);selectedDate=date;journal.value=journalDrafts.get(date)??read(`journal.${date}`)??'';countWords();text('[data-writing-heading]',`${date} ${t('的手记','journal')}`);text('[data-writing-status]',t('手记只保存在当前浏览器。','Your note stays in this browser.'));}
  journal.value=read(`journal.${selectedDate}`)??'';
  function countWords(){text('[data-writing-count]',`${Array.from(journal.value).length} / 5000`);}
  countWords();
  journal.addEventListener('input',()=>{countWords();text('[data-writing-status]',t('还没收好，记得保存。','An unsaved thought. Keep it when you’re ready.'));},{signal});
  const prompts:[string,string][]=[['最近哪一个微小的瞬间，让你觉得生活很好？','What small moment recently made life feel good?'],['如果今天是一种颜色，会是什么？','If today were a colour, what would it be?'],['写下一个你想慢慢实现的小愿望。','Write down one small wish you want to make real.']];
  let promptIndex=0;

  // Roast Lab: changing options updates the order; collecting updates the passport.
  const beans:Record<string,{zh:string;en:string;price:number;origin:string;notes:[string,string];profile:number[];sca:number}>={
    mist:{zh:'晨雾',en:'Morning mist',price:58,origin:'Ethiopia · Guji · Natural',notes:['白桃 · 茉莉 · 蜂蜜','Peach · Jasmine · Honey'],profile:[8.4,8.8,6.1,9.2,8],sca:86.5},
    dusk:{zh:'赤霞',en:'Evening glow',price:52,origin:'Colombia · Huila · Washed',notes:['红苹果 · 焦糖 · 可可','Red apple · Caramel · Cocoa'],profile:[7.2,8.6,8,5.4,8.2],sca:85},
    forest:{zh:'林野',en:'Forest notes',price:48,origin:'Brazil · Cerrado · Natural',notes:['榛果 · 黑巧 · 奶油','Hazelnut · Dark chocolate · Cream'],profile:[5.1,8.3,9,3.6,8.5],sca:84},
  };
  let bean='mist',cup=8,temperature='hot',quantity=1,delivery='pickup',coffeeScreen=0;
  let order:{price:number;quantity:number;bean:string;cup:number;temperature:string;delivery:string}|null=null;
  let phase=-1,collected=true,cups=12,spent=428;
  function coffeeStep(step:number){coffeeScreen=Math.max(0,Math.min(3,step));q('[data-coffee]').dataset.coffeeScreen=String(coffeeScreen);all('[data-coffee-phone]').forEach(el=>el.classList.toggle('is-active',Number(el.dataset.coffeePhone)===coffeeScreen));all('.coffee-step-nav [data-coffee-step]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.coffeeStep)===coffeeScreen)));}
  const price=()=> (beans[bean].price+(cup===12?8:0))*quantity;
  function coffeeSelection(){
    const current=beans[bean];
    text('[data-coffee-name]',t(current.zh,current.en));text('[data-coffee-origin]',current.origin);text('[data-coffee-base-price]',`¥${current.price}`);text('[data-coffee-price]',`¥${price()}`);text('[data-coffee-quantity]',String(quantity));pressed('[data-coffee-size]','data-coffee-size',String(cup));pressed('[data-coffee-temp]','data-coffee-temp',temperature);
    text('[data-coffee-aroma]',t(...current.notes));text('[data-coffee-sca]',`SCA ${current.sca}`);
    const corners=[[120,20],[170,56],[151,114],[89,114],[70,56]];
    const points=corners.map(([x,y],i)=>`${120+(x-120)*current.profile[i]/10} ${72+(y-72)*current.profile[i]/10}`);
    q('[data-coffee-profile]').setAttribute('d',`M${points.join('L')}Z`);
    const labels=[t('酸度','Acidity'),t('甜感','Sweetness'),t('醇厚','Body'),t('花香','Floral'),t('余韵','Finish')].map((label,i)=>`${label} ${current.profile[i].toFixed(1)}`);
    all('[data-coffee-radar] text').forEach((el,i)=>{el.textContent=labels[i];});q('[data-coffee-radar]').setAttribute('aria-label',labels.join(', '));
    const bag=q('.coffee-detail-art .coffee-bag');bag.querySelectorAll('text')[1].textContent=current.zh;
    const colors=bean==='dusk'?['#c59476','#af775c']:bean==='forest'?['#a6a084','#817a5f']:['#92a888','#738d6c'];
    bag.querySelectorAll('path').forEach((path,i)=>{if(i<2)path.setAttribute('fill',colors[i]);});
  }
  function renderOrder(){
    const names:[string,string][]=[['已接单，正在准备。','Order received. Getting ready.'],['现磨，唤醒一支豆。','Grinding your freshly roasted beans.'],['手冲萃取中','Your pour-over is brewing.'],['咖啡好了，慢慢享用。','Your coffee is ready. Enjoy the moment.']];
    text('[data-coffee-progress-label]',phase<0?t('等待你的手冲单','Ready when you are'):t(...names[phase]));
    text('[data-coffee-progress-percent]',`${phase<0?0:[10,35,70,100][phase]}%`);
    all('[data-coffee-phase]').forEach((el,i)=>{el.classList.toggle('is-complete',i<phase);el.classList.toggle('is-current',i===phase);});
    q<HTMLButtonElement>('[data-coffee-next]').disabled=phase<0||phase===3;
    q<HTMLButtonElement>('[data-coffee-collect]').disabled=phase!==3||collected;
  }
  root.addEventListener('click',event=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||!root.contains(button))return;
    const d=button.dataset;
    if(d.demoTab)selectDemo(d.demoTab);
    if(d.pulseView)pulseView(d.pulseView);
    if('pulseMood'in d){const night=q('[data-pulse]').dataset.mood!=='night';q('[data-pulse]').dataset.mood=night?'night':'paper';button.setAttribute('aria-pressed',String(night));}
    if(d.pulseRange){range=Number(d.pulseRange);pressed('[data-pulse-range]','data-pulse-range',d.pulseRange);updateCharts();}
    if(d.pulseMetric){metric=Number(d.pulseMetric);pressed('[data-pulse-metric]','data-pulse-metric',d.pulseMetric);all('[data-heat-day]').forEach((el,i)=>{const value=(i*(13+metric*2)+Math.floor(i/7)*3)%11;const level=value>7?0:value%5;el.dataset.level=String(level);el.setAttribute('aria-label',`${el.dataset.date} · ${level*(metric+1)*12}`);el.title=el.getAttribute('aria-label')!;});}
    if('heatDay'in d){all('[data-heat-day]').forEach(el=>{el.setAttribute('aria-pressed',String(el===button));el.tabIndex=el===button?0:-1;});text('[data-pulse-date-note]',`${d.date} · ${Number(d.level)*12} ${t('分','pts')}`);selectDay(d.date!,Number(d.level)*12);q('[data-pulse-view="daily"]').focus();}
    if('pulseOpenDay'in d)selectDay('2026-10-26',108.4);
    if('focusToggle'in d){if(focusEnd){remaining=Math.max(0,Math.ceil((focusEnd-Date.now())/1000));focusEnd=0;}else{focusEnd=Date.now()+remaining*1000;}text('[data-focus-status]',focusEnd?t('这段时间，只做一件事。','Just one thing for the next little while.'):t('稍作停留，随时继续。','Take a breath. Resume when you’re ready.'));updateFocus();}
    if('focusReset'in d){focusEnd=0;remaining=1500;text('[data-focus-status]',t('此刻，心无旁骛。','One thing at a time.'));updateFocus();}
    if(d.taskFilter){taskFilter=d.taskFilter;renderTasks();}
    if('taskAdd'in d){q('[data-task-form]').hidden=false;q<HTMLInputElement>('#demo-task-input').focus();}
    if('taskCancel'in d){q('[data-task-form]').hidden=true;q('[data-task-add]').focus();}
    if('taskUndo'in d&&taskUndo){tasks=taskUndo;taskUndo=null;renderTasks();text('[data-task-status]',t('已撤销上一步。','Last change undone.'));}
    if('calendarPrev'in d||'calendarNext'in d){const next=new Date(calendarYear,calendarMonth+('calendarNext'in d?1:-1),1);calendarYear=next.getFullYear();calendarMonth=next.getMonth();renderCalendar();}
    if('calendarToday'in d){const now=new Date();calendarYear=now.getFullYear();calendarMonth=now.getMonth();openJournal(`${calendarYear}-${String(calendarMonth+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`);renderCalendar();}
    if(d.calendarDate){openJournal(d.calendarDate);renderCalendar();}
    if('writingNew'in d){journal.focus();journal.scrollIntoView({block:'center',behavior:'auto'});}
    if('writingPrompt'in d){text('[data-writing-heading]',t(...prompts[promptIndex++%prompts.length]));journal.focus();}
    if('writingSave'in d){const saved=write(`journal.${selectedDate}`,journal.value);text('[data-writing-status]',saved?t('已收好，下次打开还在。','Saved here for your next visit.'):t('浏览器未允许保存，请先复制手记。','Storage is unavailable. Please copy your note.'));}
    if(d.coffeeStep)coffeeStep(Number(d.coffeeStep));
    if(d.coffeeMode){q('[data-coffee]').dataset.coffeeMode=d.coffeeMode;pressed('button[data-coffee-mode]','data-coffee-mode',d.coffeeMode);coffeeStep(coffeeScreen);}
    if(d.coffeeExpand){q('[data-coffee]').dataset.coffeeMode='single';pressed('button[data-coffee-mode]','data-coffee-mode','single');coffeeStep(Number(d.coffeeExpand));}
    if(d.coffeeDelivery){delivery=d.coffeeDelivery;pressed('[data-coffee-delivery]','data-coffee-delivery',delivery);text('[data-coffee-location]',delivery==='pickup'?t('武康路店 · 步行 4 分钟 · 约 12 分钟','Wukang Rd · 4 min walk · About 12 min'):t('示例地址 · 武康路 87 号 · 约 25 分钟','Sample address · 87 Wukang Rd · About 25 min'));}
    if(d.coffeeFilter){pressed('[data-coffee-filter]','data-coffee-filter',d.coffeeFilter);all('[data-flavour]').forEach(el=>{el.hidden=d.coffeeFilter!=='all'&&el.dataset.flavour!==d.coffeeFilter;});}
    if(d.coffeeBean){bean=d.coffeeBean;coffeeSelection();coffeeStep(1);}
    if('coffeeFavourite'in d){const active=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(active));button.style.color=active?'var(--coffee-brown)':'';button.style.background=active?'var(--demo-tint)':'';}
    if(d.coffeeSize){cup=Number(d.coffeeSize);coffeeSelection();}
    if(d.coffeeTemp){temperature=d.coffeeTemp;coffeeSelection();}
    if(d.coffeeQty){quantity=Math.min(9,Math.max(1,quantity+Number(d.coffeeQty)));coffeeSelection();}
    if('coffeeOrder'in d){order={price:price(),quantity,bean,cup,temperature,delivery};phase=0;collected=false;text('[data-coffee-ticket]','024');text('[data-coffee-cart]',String(quantity));text('[data-coffee-ticket-note]',`${t(beans[bean].zh,beans[bean].en)} · ${cup} oz · ${temperature==='hot'?t('热饮','Hot'):t('冰饮','Iced')} × ${quantity}`);renderOrder();coffeeStep(2);}
    if('coffeeNext'in d&&phase>=0&&phase<3){phase++;renderOrder();}
    if('coffeeCollect'in d&&order&&!collected&&phase===3){collected=true;cups+=order.quantity;spent+=order.price;text('[data-coffee-cups]',String(cups));text('[data-coffee-spend]',`¥${spent}`);text('[data-coffee-cart]','0');const stamp={mist:0,dusk:1,forest:3}[order.bean];all('[data-coffee-stamp]').forEach(el=>el.classList.toggle('just-collected',Number(el.dataset.coffeeStamp)===stamp));text('[data-coffee-receipt]',t(`已记下 ${order.quantity} 杯${beans[order.bean].zh}。今天的风味，收进护照里。`,`${order.quantity} cup(s) of ${beans[order.bean].en}, added to your tasting passport.`));renderOrder();coffeeStep(3);}
  },{signal});
  // Keep active samples in the chosen language without rebuilding user inputs.
  const languageObserver=new MutationObserver(()=>{materials.syncPhotoLanguage();renderTasks();renderCalendar();coffeeSelection();renderOrder();updateCharts();updateFocus();});
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  renderTasks();renderCalendar();coffeeSelection();coffeeStep(0);renderOrder();updateFocus();
  selectDemo(new URL(location.href).searchParams.get('demo')??'pulse',false);
  return ()=>{ac.abort();clearInterval(focusTimer);languageObserver.disconnect();for(const handle of chartHandles.values())handle.destroy();root.removeAttribute('data-ready');};
}
