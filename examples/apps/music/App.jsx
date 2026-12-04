import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Disc3,
  Heart,
  Radio,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ListMusic,
  ListPlus,
  Volume2,
  X,
  ArrowUp,
  ArrowLeft,
  Headphones,
} from 'lucide-react';
import { mount, useStored, useText, Button, IconButton, Brand, Dialog, Notice } from '@shared/ui.jsx';
import './style.css';

const records = [
  {
    id: 'undertow',
    title: 'Undertow',
    artist: 'Mira Coast',
    genre: 'Ambient / Downtempo',
    tracks: [
      ['undertow', 'Undertow', 37],
      ['low-tide', 'Low Tide', 39],
    ],
  },
  {
    id: 'ochre',
    title: 'Ochre Hours',
    artist: 'Arden Vale',
    genre: 'Electronic / Pulse',
    tracks: [
      ['red-shift', 'Red Shift', 28],
      ['afterglow', 'Afterglow', 30],
    ],
  },
  {
    id: 'canopy',
    title: 'Under Canopy',
    artist: 'Haru Field',
    genre: 'Organic / Ambient',
    tracks: [
      ['canopy', 'Canopy', 34],
      ['fern', 'Fern', 33],
    ],
  },
];
const tracks = records.flatMap((album) =>
  album.tracks.map(([id, title, duration]) => ({ id, title, duration, album })),
);
const trackById = (id) => tracks.find((track) => track.id === id);
const covers = import.meta.glob('./assets/*.webp', { eager: true, import: 'default' });
const audioFiles = import.meta.glob('./assets/*.mp3', { eager: true, import: 'default' });
const cover = (album) => covers['./assets/' + album.id + '.webp'];
const clock = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');

function App() {
  const t = useText(),
    player = useRef(null);
  const [view, setView] = useState('browse'),
    [albumId, setAlbumId] = useState(null),
    [queueOpen, setQueueOpen] = useState(false),
    [mood, setMood] = useState('calm');
  const [liked, setLiked] = useStored('music.liked', ['low-tide']),
    [queue, setQueue] = useStored('music.queue', ['undertow', 'low-tide', 'canopy']),
    [selected, setSelected] = useStored('music.track', 'undertow'),
    [volume, setVolume] = useStored('music.volume', 0.65);
  const [playing, setPlaying] = useState(false),
    [position, setPosition] = useState(0),
    [duration, setDuration] = useState(0),
    [notice, setNotice] = useState('');
  const active = trackById(selected) || tracks[0],
    album = records.find((r) => r.id === albumId);
  const pendingPlay = useRef(false);
  useEffect(() => {
    player.current.volume = volume;
  }, [volume]);
  function play() {
    player.current.play().catch(() => {
      pendingPlay.current = false;
      setNotice(t('播放未开始，请再按一次播放。', 'Playback could not start. Press play to retry.'));
    });
  }
  function select(id) {
    if (!trackById(id)) return;
    setNotice('');
    setQueue((q) => (q.includes(id) ? q : [...q, id]));
    if (id === selected) {
      play();
      return;
    }
    pendingPlay.current = true;
    setPosition(0);
    setDuration(0);
    setSelected(id);
  }
  function skip(direction, ended = false) {
    const i = queue.indexOf(active.id);
    if (direction < 0 && position > 3) {
      player.current.currentTime = 0;
      return;
    }
    const next = queue[i + direction];
    if (next) select(next);
    else if (ended) {
      pendingPlay.current = false;
      setPlaying(false);
    }
  }
  function toggleLike(id) {
    setLiked((ids) => (ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id]));
  }
  function show(id) {
    setView(id);
    setAlbumId(null);
  }
  const stationIds =
    mood === 'pulse'
      ? ['red-shift', 'afterglow', 'fern']
      : mood === 'night'
        ? ['low-tide', 'afterglow', 'undertow']
        : ['canopy', 'fern', 'low-tide'];
  const visible = album
    ? tracks.filter((tr) => tr.album === album)
    : view === 'library'
      ? tracks.filter((tr) => liked.includes(tr.id))
      : view === 'radio'
        ? stationIds.map(trackById)
        : tracks;
  return (
    <div className="side-a">
      <header className="music-header">
        <Brand icon={AudioLines}>Side A</Brand>
        <nav aria-label={t('音乐导航', 'Music navigation')}>
          {[
            ['browse', Disc3, '发现', 'Discover'],
            ['library', Heart, '收藏', 'Library'],
            ['radio', Radio, '电台', 'Radio'],
          ].map(([id, Icon, zh, en]) => (
            <button aria-current={view === id && !album} key={id} onClick={() => show(id)}>
              <Icon size={16} />
              {t(zh, en)}
            </button>
          ))}
        </nav>
        <IconButton icon={ListMusic} label={t('播放队列', 'Play queue')} onClick={() => setQueueOpen(true)} />
      </header>
      <main className="music-body">
        {view === 'browse' && (
          <section
            className="release-hero"
            style={{
              backgroundImage:
                'linear-gradient(90deg,#181427e8,transparent 88%),url(' + cover(album || records[0]) + ')',
            }}
          >
            <div>
              {album ? (
                <button className="back-disc" onClick={() => setAlbumId(null)}>
                  <ArrowLeft size={15} />
                  {t('所有唱片', 'All records')}
                </button>
              ) : (
                <span className="music-kicker">
                  <Headphones size={13} />
                  {t('本周选片', 'Record of the week')}
                </span>
              )}
              <h1>{(album || records[0]).title}</h1>
              <p>
                {(album || records[0]).artist} · {(album || records[0]).genre}
              </p>
              <Button
                primary
                icon={Play}
                onClick={() => {
                  const ids = (album || records[0]).tracks.map(([id]) => id);
                  setQueue(ids);
                  select(ids[0]);
                }}
              >
                {t('播放唱片', 'Play record')}
              </Button>
            </div>
          </section>
        )}
        {view === 'browse' && !album && (
          <>
            <div className="section-line">
              <h2>{t('唱片架', 'Record shelf')}</h2>
              <span>03 LPs</span>
            </div>
            <div className="record-shelf">
              {records.map((r) => (
                <button key={r.id} onClick={() => setAlbumId(r.id)}>
                  <img src={cover(r)} alt="" />
                  <span>
                    <b>{r.title}</b>
                    <small>{r.artist}</small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
        {view === 'radio' && (
          <section className="station-panel">
            <Radio size={28} />
            <h1>{t('专注电台', 'Listening radio')}</h1>
            <p>{t('按节奏与氛围编排三首曲目。', 'A three-track sequence matched by tempo and mood.')}</p>
            <div className="actions">
              {[
                ['calm', '专注', 'Focus'],
                ['pulse', '律动', 'Pulse'],
                ['night', '夜间', 'Night'],
              ].map(([v, z, e]) => (
                <Button key={v} aria-pressed={mood === v} onClick={() => setMood(v)}>
                  {t(z, e)}
                </Button>
              ))}
              <Button
                primary
                icon={Play}
                onClick={() => {
                  setQueue(stationIds);
                  select(stationIds[0]);
                }}
              >
                {t('播放电台', 'Start radio')}
              </Button>
            </div>
          </section>
        )}
        <div className="section-line">
          <h2>
            {view === 'library'
              ? t('我的收藏', 'Your library')
              : album
                ? t('唱片曲目', 'Track listing')
                : view === 'radio'
                  ? t('电台选曲', 'Station sequence')
                  : t('工作室曲库', 'Studio tracks')}
          </h2>
          <span>{visible.length} TRACKS</span>
        </div>
        <div className="music-tracks">
          {visible.map((tr, i) => (
            <div key={tr.id} className={'music-track ' + (tr.id === active.id ? 'is-current' : '')}>
              <button className="track-name" onClick={() => select(tr.id)}>
                <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                <img src={cover(tr.album)} alt="" />
                <span>
                  <b>{tr.title}</b>
                  <small>{tr.album.artist}</small>
                </span>
              </button>
              <span className="mono">{clock(tr.duration)}</span>
              <IconButton
                icon={Heart}
                label={t('收藏 ', 'Like ') + tr.title}
                aria-pressed={liked.includes(tr.id)}
                onClick={() => toggleLike(tr.id)}
              />
              <IconButton
                icon={ListPlus}
                label={t('加入队列 ', 'Queue ') + tr.title}
                onClick={() => {
                  setQueue((q) => (q.includes(tr.id) ? q : [...q, tr.id]));
                  setNotice(tr.title + t(' 已在队列中', ' is in the queue'));
                }}
              />
            </div>
          ))}
          {!visible.length && (
            <p className="empty">
              {t('点按曲目旁的爱心即可收藏。', 'Use the heart next to a track to save it.')}
            </p>
          )}
        </div>
        <Notice>{notice}</Notice>
      </main>
      <footer className="player" data-icen-flavor-surface="cover">
        <div className="now-playing">
          <img src={cover(active.album)} alt="" />
          <span>
            <b>{active.title}</b>
            <small>{active.album.artist}</small>
          </span>
        </div>
        <div className="transport">
          <IconButton
            icon={SkipBack}
            label={t('上一首', 'Previous track')}
            disabled={!position && queue.indexOf(active.id) <= 0}
            onClick={() => skip(-1)}
          />
          <IconButton
            icon={playing ? Pause : Play}
            label={playing ? t('暂停', 'Pause') : t('播放', 'Play')}
            onClick={() => (playing ? player.current.pause() : play())}
          />
          <IconButton
            icon={SkipForward}
            label={t('下一首', 'Next track')}
            disabled={queue.indexOf(active.id) >= queue.length - 1}
            onClick={() => skip(1)}
          />
        </div>
        <label className="seek">
          <span>{clock(position)}</span>
          <input
            aria-label={t('播放进度', 'Seek')}
            type="range"
            min="0"
            max={duration || active.duration}
            step=".1"
            value={position}
            onChange={(e) => {
              if (duration) {
                player.current.currentTime = Number(e.target.value);
                setPosition(Number(e.target.value));
              }
            }}
          />
          <span>{clock(duration || active.duration)}</span>
        </label>
        <label className="volume">
          <Volume2 size={15} />
          <input
            type="range"
            aria-label={t('音量', 'Volume')}
            min="0"
            max="1"
            step=".01"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      </footer>
      <audio
        ref={player}
        src={audioFiles['./assets/' + active.id + '.mp3']}
        preload="metadata"
        onLoadedMetadata={() => {
          setDuration(player.current.duration);
          if (pendingPlay.current) {
            pendingPlay.current = false;
            play();
          }
        }}
        onTimeUpdate={() => setPosition(player.current.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => skip(1, true)}
        onError={() => setNotice(t('这首音轨暂时无法载入。', 'This audio file could not be loaded.'))}
      />
      {queueOpen && (
        <Dialog title={t('播放队列', 'Play queue')} onClose={() => setQueueOpen(false)}>
          <div className="stack">
            {queue.map((id, i) => {
              const tr = trackById(id);
              return (
                tr && (
                  <div className="queue-row" key={id}>
                    <button onClick={() => select(id)}>
                      {i + 1}. {tr.title}
                    </button>
                    <IconButton
                      icon={ArrowUp}
                      label={t('上移 ', 'Move up ') + tr.title}
                      disabled={i === 0}
                      onClick={() =>
                        setQueue((q) => {
                          const a = [...q];
                          [a[i], a[i - 1]] = [a[i - 1], a[i]];
                          return a;
                        })
                      }
                    />
                    <IconButton
                      icon={X}
                      label={t('移除 ', 'Remove ') + tr.title}
                      disabled={id === active.id}
                      onClick={() => setQueue((q) => q.filter((v) => v !== id))}
                    />
                  </div>
                )
              );
            })}
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
