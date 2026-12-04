import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { X } from 'lucide-react';
import '@icen.ai/ui/ui.css';
import './base.css';

const Language = createContext('zh-CN');
export function useText() {
  const lang = useContext(Language);
  return (zh, en) => (lang.startsWith('en') ? en : zh);
}

function Environment({ children }) {
  const root = document.documentElement;
  const [lang, setLang] = useState(root.lang);
  useEffect(() => {
    let host;
    try {
      if (window.parent !== window) host = window.parent.document.documentElement;
    } catch {
      /* External embeds use the browser locale. */
    }
    function sync() {
      root.lang =
        host?.lang || (navigator.languages?.some((value) => /^zh/i.test(value)) ? 'zh-CN' : 'en-US');
      for (const name of [
        'data-icen-theme',
        'data-icen-style',
        'data-icen-preset',
        'data-icen-transparency',
      ]) {
        const value = host?.getAttribute(name);
        if (value) root.setAttribute(name, value);
        else root.removeAttribute(name);
      }
      setLang(root.lang);
    }
    sync();
    if (!host) return;
    const observer = new MutationObserver(sync);
    observer.observe(host, {
      attributes: true,
      attributeFilter: [
        'lang',
        'data-icen-theme',
        'data-icen-style',
        'data-icen-preset',
        'data-icen-transparency',
      ],
    });
    return () => observer.disconnect();
  }, []);
  return <Language.Provider value={lang}>{children}</Language.Provider>;
}

export function mount(App) {
  createRoot(document.getElementById('root')).render(
    <Environment>
      <App />
    </Environment>,
  );
}

// Keep each client's data separate, including when all clients share the gallery origin.
export function useStored(key, initial) {
  const storageKey = 'icen.examples.v1.' + key;
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) {
        const saved = JSON.parse(raw);
        if (
          saved !== null &&
          typeof saved === typeof initial &&
          Array.isArray(saved) === Array.isArray(initial)
        )
          return saved;
      }
    } catch {
      /* Private browsing and invalid saved data use the sample records. */
    }
    return initial;
  });
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* The current session remains usable. */
    }
  }, [storageKey, value]);
  return [value, setValue];
}

export function Button({ children, icon: Icon, primary, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'icen-btn action ' + (primary ? 'action-primary ' : '') + className}
      {...props}
    >
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}
export function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} {...props}>
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
export function Tag({ children, tone = '' }) {
  return (
    <span className={'icen-pill tag ' + tone} data-icen-flavor-surface="trim">
      {children}
    </span>
  );
}
export function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  const t = useText();
  return (
    <dialog
      ref={ref}
      className="app-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-head">
        <h2 id={id}>{title}</h2>
        <IconButton icon={X} label={t('关闭', 'Close')} onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}
export function Notice({ children }) {
  return (
    <div className="notice" role="status">
      {children}
    </div>
  );
}
export function Brand({ icon: Icon, children }) {
  return (
    <div className="brand">
      <span className="brand-icon">
        <Icon size={19} strokeWidth={2.2} aria-hidden="true" />
      </span>
      {children}
    </div>
  );
}
