import { stations, tideLine, tideTime, tideX, tideY } from './demo-tides';

function initMetronome(host: HTMLElement, signal: AbortSignal) {
  const speed = host.querySelector<HTMLInputElement>('#demo-bpm')!;
  const display = host.querySelector<HTMLOutputElement>('[data-bpm]')!;
  const play = host.querySelector<HTMLButtonElement>('[data-play]')!;
  const lamps = Array.from(host.querySelectorAll<HTMLElement>('.metro-lamps i'));
  let meter = 4;
  let beat = 0;
  let playing = false;
  let timer = 0;
  let audio: AudioContext | undefined;

  function tick() {
    lamps.forEach((lamp, i) => lamp.classList.toggle('lit', i === beat));
    if (audio?.state === 'running') {
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      const now = audio.currentTime;
      oscillator.frequency.value = beat === 0 ? 1050 : 680;
      volume.gain.setValueAtTime(.16, now);
      volume.gain.exponentialRampToValueAtTime(.001, now + .045);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(now);
      oscillator.stop(now + .05);
    }
    beat = (beat + 1) % meter;
    timer = window.setTimeout(tick, 60000 / Number(speed.value));
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    beat = 0;
    lamps.forEach(lamp => lamp.classList.remove('lit'));
    play.setAttribute('aria-pressed', 'false');
    host.querySelector<HTMLElement>('[data-play-label]')!.hidden = false;
    host.querySelector<HTMLElement>('[data-stop-label]')!.hidden = true;
  }
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    const silent = host.querySelector<HTMLElement>('[data-silent]')!;
    try {
      audio ??= new AudioContext();
      void audio.resume().then(() => { silent.hidden = true; }, () => { silent.hidden = false; });
    } catch { silent.hidden = false; }
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    host.querySelector<HTMLElement>('[data-play-label]')!.hidden = true;
    host.querySelector<HTMLElement>('[data-stop-label]')!.hidden = false;
    tick();
  }, { signal });
  speed.addEventListener('input', () => { display.value = speed.value; }, { signal });
  host.addEventListener('change', event => {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || radio.name !== 'demo-meter') return;
    meter = Number(radio.value);
    beat = 0;
    lamps.forEach((lamp, i) => { lamp.hidden = i >= meter; lamp.classList.remove('lit'); });
  }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, { signal });
  window.addEventListener('pagehide', stop, { signal });
  signal.addEventListener('abort', () => { stop(); if (audio) void audio.close().catch(() => {}); }, { once: true });
  return stop;
}

export function initMaterialDemos(root: HTMLElement, signal: AbortSignal) {
  const stopMetronome = initMetronome(root.querySelector('[data-metronome]')!, signal);
  const bindery = root.querySelector<HTMLElement>('[data-bindery]')!;
  const book = bindery.querySelector<HTMLElement>('[data-book]')!;
  bindery.addEventListener('input', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.id === 'book-title') book.querySelector<HTMLElement>('[data-cover-title]')!.textContent = input.value;
    if (input.id === 'book-author') book.querySelector<HTMLElement>('[data-cover-author]')!.textContent = input.value;
    if (input.name === 'book-color') book.style.setProperty('--book-color', input.value);
    if (input.name === 'book-format') book.dataset.format = input.value;
  }, { signal });

  const table = root.querySelector<HTMLElement>('[data-light-table]')!;
  const frames = Array.from(table.querySelectorAll<HTMLElement>('[data-frame]'));
  table.addEventListener('change', event => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.name === 'demo-negative') {
      frames.forEach(frame => { frame.hidden = frame.dataset.frame !== input.value; });
    }
  }, { signal });
  const zoom = table.querySelector<HTMLInputElement>('#plate-zoom')!;
  zoom.addEventListener('input', () => {
    table.style.setProperty('--plate-zoom', zoom.value);
    table.querySelector<HTMLOutputElement>('output')!.value = zoom.value + '×';
  }, { signal });
  function syncPhotoLanguage() {
    const english = document.documentElement.lang.startsWith('en');
    for (const img of table.querySelectorAll<HTMLImageElement>('img[data-alt-en]')) img.alt = (english ? img.dataset.altEn : img.dataset.altZh)!;
  }
  syncPhotoLanguage();

  const tide = root.querySelector<HTMLElement>('[data-tides]')!;
  const hourInput = tide.querySelector<HTMLInputElement>('#demo-tide-hour')!;
  function renderTide() {
    const selected = tide.querySelector<HTMLInputElement>('input[name="demo-station"]:checked')!;
    const { heights } = stations[Number(selected.value)];
    const hour = Number(hourInput.value);
    const height = heights[hour];
    const low = Math.min(...heights), high = Math.max(...heights);
    const format = (h: number) => h.toFixed(1) + ' m · ' + tideTime(heights.indexOf(h));
    tide.querySelector<HTMLOutputElement>('[data-height]')!.value = height.toFixed(1);
    tide.querySelector('[data-hour]')!.textContent = tideTime(hour);
    hourInput.setAttribute('aria-valuetext', tideTime(hour));
    tide.querySelector('[data-high]')!.textContent = format(high);
    tide.querySelector('[data-low]')!.textContent = format(low);
    const path = tideLine(heights);
    tide.querySelector('[data-tide-line]')!.setAttribute('d', path);
    tide.querySelector('[data-tide-fill]')!.setAttribute('d', path + ' L480 164H20Z');
    const marker = tide.querySelector('[data-tide-marker]')!;
    const dot = tide.querySelector('[data-tide-dot]')!;
    marker.setAttribute('x1', String(tideX(hour)));
    marker.setAttribute('x2', String(tideX(hour)));
    dot.setAttribute('cx', String(tideX(hour)));
    dot.setAttribute('cy', String(tideY(height)));
  }
  tide.addEventListener('input', renderTide, { signal });
  return { stopMetronome, syncPhotoLanguage };
}
