import { useEffect, useRef, useState } from 'react';
import { MODEL_DOWNLOAD_MB } from '../content/performance';
import { describeBackend } from '../lib/backend';
import { getBackendInfo } from '../lib/fecalvision';
import { getSyncStatusInfo } from '../lib/syncStatus';
import {
  CheckIcon,
  CloudCheckIcon,
  CloudOffIcon,
  CloudSyncIcon,
  InstallIcon,
  ShieldIcon,
  WaitIcon,
  WarnIcon,
} from './icons';

export function SyncStatusIcon({ status }) {
  const IconComponent =
    status === 'synced' ? CloudCheckIcon : status === 'syncing' ? CloudSyncIcon : CloudOffIcon;
  return (
    <span className={`sync-status__icon sync-status__icon--${status}`} aria-hidden="true">
      <IconComponent />
    </span>
  );
}

export function CloudSyncButton({ syncStatus, syncError, offlineAccount, offline }) {
  const [open, setOpen] = useState(false);
  const controlRef = useRef(null);
  const timerRef = useRef(null);
  const info = getSyncStatusInfo(syncStatus, syncError, offlineAccount, offline);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsidePointer = (event) => {
      if (!controlRef.current?.contains(event.target)) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
      clearTimeout(timerRef.current);
    };
  }, [open]);

  const toggle = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    if (open) {
      setOpen(false);
      return;
    }

    setOpen(true);
    timerRef.current = setTimeout(() => {
      setOpen(false);
      timerRef.current = null;
    }, 2000);
  };

  return (
    <div ref={controlRef} className={`sync-control sync-control--${info.tone}${open ? ' sync-control--open' : ''}`}>
      <button
        type="button"
        className="sync-status-button"
        aria-label={`Cloud sync: ${info.label}`}
        aria-expanded={open}
        aria-controls="cloud-sync-status-popup"
        onClick={toggle}
      >
        <SyncStatusIcon status={syncStatus} />
      </button>
      <div
        id="cloud-sync-status-popup"
        className={`sync-status-popup${open ? ' sync-status-popup--open' : ''}`}
        role="status"
        aria-hidden={!open}
      >
        <strong>{info.label}</strong>
        <p>{info.message}</p>
      </div>
    </div>
  );
}

/**
 * Top-bar pill: one glance says (a) whether there is signal and (b) whether the
 * app is ready to work without it. (HCI: visibility of system status.)
 */
export function StatusPill({ offline, offlineReady }) {
  let tone = 'wait';
  let text = 'Getting ready';
  let icon = <WaitIcon />;

  if (offlineReady) {
    tone = 'ok';
    text = offline ? 'Offline, ready' : 'Works offline';
    icon = <CheckIcon />;
  } else if (offline) {
    tone = 'bad';
    text = 'Offline, not ready';
    icon = <WarnIcon />;
  }

  const [expanded, setExpanded] = useState(true);
  const timerRef = useRef(null);

  // Reset to expanded + restart 3s timer whenever status changes
  useEffect(() => {
    setExpanded(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setExpanded(false), 2000);
    return () => clearTimeout(timerRef.current);
  }, [tone, text]);

  const toggle = () => {
    setExpanded((v) => {
      if (!v) {
        // Re-expand and restart auto-collapse
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setExpanded(false), 3000);
      }
      return !v;
    });
  };

  return (
    <span
      className={`pill pill--${tone}${expanded ? '' : ' pill--collapsed'}`}
      role="status"
      onClick={toggle}
      style={{ cursor: 'pointer' }}
    >
      {icon}
      <span className="pill__label">{text}</span>
    </span>
  );
}

/**
 * Model loading with real progress (bytes, not a spinner), then a permanent
 * "ready" line so the farmer can trust the app before going into the coop.
 */
export function ModelStatus({ model, offlineReady, offline }) {
  if (model.status === 'error') {
    return (
      <div className="callout callout--alert" role="alert">
        <WarnIcon />
        <div>
          <p>
            <strong>Could not load.</strong>{' '}
            {offline
              ? 'You are offline and it is not saved on this phone yet. Connect once to download it.'
              : model.error}
          </p>
          <button type="button" className="button button--secondary button--compact" onClick={model.retry}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (model.status === 'loading') {
    if (model.stage === 'downloading') {
      const pct = Math.round(model.progress * 100);
      const doneMb = (model.progress * MODEL_DOWNLOAD_MB).toFixed(1);
      return (
        <div className="callout" role="status">
          <WaitIcon />
          <div className="callout__grow">
            <p>
              <strong>Downloading ({MODEL_DOWNLOAD_MB} MB).</strong> This happens once; afterwards
              the app works offline.
            </p>
            <progress max="100" value={pct} aria-label="Download progress" />
            <p className="callout__meta">
              {doneMb} of {MODEL_DOWNLOAD_MB} MB &middot; {pct}%
            </p>
          </div>
        </div>
      );
    }
    const messages = {
      checking: 'Checking this phone for a saved copy…',
      cached: 'Starting up…',
      testing: 'Checking this device for accurate, fast results…',
      warming: 'Starting up…',
    };
    return (
      <div className="callout" role="status">
        <WaitIcon />
        <p>{messages[model.stage] ?? 'Starting up…'}</p>
      </div>
    );
  }

  // The self-test has already run by the time model.status is 'ready' (see
  // loadModel() in fecalvision.js), so this is always available here.
  const backendInfo = getBackendInfo();
  const backend = backendInfo && describeBackend(backendInfo.backend);

  return offlineReady ? (
    <div className="callout callout--ok" role="status">
      <CheckIcon />
      <div className="callout__grow">
        <p>
          <strong>Ready to work without internet.</strong> It&rsquo;s saved on this phone.
        </p>
      </div>
    </div>
  ) : (
    <div className="callout" role="status">
      <WaitIcon />
      <div className="callout__grow">
        <p>
          <strong>Loaded.</strong> Saving the app for offline use…
        </p>
        {backend && <p className="callout__meta">Running on: {backend.label}</p>}
      </div>
    </div>
  );
}

/**
 * The install call to action. Says what installing GIVES the user, not just
 * "Install". Chrome/Edge/Android get a real button (the browser's own prompt);
 * iOS Safari has no such API, so it gets Add to Home Screen steps instead.
 * Renders nothing once the app is installed.
 */
export function InstallPanel({ install }) {
  if (install.installed) return null;
  if (!install.canPrompt && !install.showIosHelp) return null;

  return (
    <section className="install" aria-labelledby="install-title">
      <div className="install__head">
        <InstallIcon />
        <h3 id="install-title">Install to use without internet</h3>
      </div>
      {install.canPrompt ? (
        <>
          <p>
            Puts FecalVision on your home screen. Once installed and saved, it opens in the coop with
            no signal.
          </p>
          <button type="button" className="button button--primary" onClick={install.install}>
            Install FecalVision
          </button>
        </>
      ) : (
        <>
          <p>To put FecalVision on your home screen so it works without signal:</p>
          <ol className="install__steps">
            <li>
              Tap the <strong>Share</strong> button in Safari (the square with an arrow).
            </li>
            <li>
              Scroll down and tap <strong>Add to Home Screen</strong>.
            </li>
            <li>
              Tap <strong>Add</strong>, then open FecalVision from your home screen.
            </li>
          </ol>
        </>
      )}
    </section>
  );
}

/** Reassurance line used in the menu: where the photos go (nowhere). */
export function PrivacyNote() {
  return (
    <p className="privacy">
      <ShieldIcon />
      <span>Photos are analysed on this phone and never uploaded.</span>
    </p>
  );
}
