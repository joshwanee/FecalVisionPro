import { useEffect, useRef, useState } from 'react';
import { RETAKE_TIPS } from '../content/guidance';
import { CheckIcon, WaitIcon, WarnIcon } from './icons';

const QUALITY_TIPS = {
  light: 'Use even lighting with no shadows on the dropping.',
  sharpness: RETAKE_TIPS[3],
  framing: RETAKE_TIPS[1],
};

/**
 * Photo-quality status, kept compact so the camera preview keeps most of the
 * screen:
 *   - three chips (Light / Focus / Distance), each with an icon AND a word, so
 *     nothing depends on colour alone (glare, colour blindness);
 *   - one line of plain advice for the most important problem.
 * The advice line is a polite live region, so a screen reader announces changes
 * without interrupting.
 */
export default function QualityChecklist({ quality }) {
  const [activeId, setActiveId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [lastActiveId, setLastActiveId] = useState(null);
  const interactionRef = useRef(null);
  const timerRef = useRef(null);
  const activeCheck = quality?.checks.find((check) => check.id === activeId);
  const displayedCheck = activeCheck ?? quality?.checks.find((check) => check.id === lastActiveId);

  const dismissCheck = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    setActiveId(null);
    setHoveredId(null);
  };

  const showCheck = (id, fromHover = false) => {
    clearTimeout(timerRef.current);
    setLastActiveId(id);
    setActiveId(id);
    setHoveredId(fromHover ? id : null);
    timerRef.current = setTimeout(() => {
      setActiveId(null);
      setHoveredId(null);
      timerRef.current = null;
    }, 3000);
  };

  useEffect(() => {
    const closeOnOutsidePointer = (event) => {
      const target = event.target;
      const isChipOrPopover = target instanceof Element && target.closest('.chip, .checks__popover');
      if (!interactionRef.current?.contains(target) || !isChipOrPopover) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setActiveId(null);
        setHoveredId(null);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setActiveId(null);
        setHoveredId(null);
      }
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
      clearTimeout(timerRef.current);
    };
  }, []);

  let message = 'Checking the picture…';
  if (quality) {
    if (!quality.ok) message = `${quality.problems[0].message}.`;
    else if (quality.checks.every((c) => c.ok)) message = 'All checks passed. Ready to capture.';
  }

  return (
    <div className="checks">
      <div
        className="checks__interactive"
        ref={interactionRef}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch' && hoveredId !== null) dismissCheck();
        }}
      >
        <ul className="checks__chips" aria-label="Photo quality checks">
          {(quality?.checks ?? []).map((c) => {
            const isActive = activeId === c.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  className={`chip ${c.ok === false ? 'chip--bad' : c.ok ? 'chip--ok' : 'chip--wait'}`}
                  aria-expanded={isActive}
                  aria-controls={isActive ? 'quality-check-info' : undefined}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'touch') showCheck(c.id, true);
                  }}
                  onClick={() => showCheck(c.id)}
                >
                  {c.ok === false ? <WarnIcon /> : c.ok ? <CheckIcon /> : <WaitIcon />}
                  <span>{c.label}</span>
                  <span className="sr-only">{c.ok === false ? 'problem' : c.ok ? 'passed' : 'waiting'}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div
          id="quality-check-info"
          className={`checks__popover ${displayedCheck ? `checks__popover--${displayedCheck.id}` : ''}`}
          role="region"
          aria-labelledby="quality-check-title"
          aria-hidden={!activeCheck}
        >
          {displayedCheck && (
            <>
              <div className="checks__popover-heading">
                <h3 id="quality-check-title">{displayedCheck.label}</h3>
                <span className={`checks__popover-status ${displayedCheck.ok === false ? 'checks__popover-status--bad' : ''}`}>
                  {displayedCheck.ok === false ? 'Needs attention' : displayedCheck.ok ? 'Looking good' : 'Waiting'}
                </span>
              </div>
              <p className="checks__popover-label">What to do</p>
              <p>{displayedCheck.ok === true ? QUALITY_TIPS[displayedCheck.id] : `${displayedCheck.message}.`}</p>
            </>
          )}
        </div>
      </div>
      <p className={`checks__message ${quality && !quality.ok ? 'checks__message--bad' : ''}`} role="status">
        {message}
      </p>
    </div>
  );
}
