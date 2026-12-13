// One module at a time, in a popup over the crawler hub: the sheet stays short
// and the heavy panels (bay, board, workshop) only load when they are opened.
import { useEffect, type ReactNode } from 'react';

interface Props {
  kicker?: string;
  title: string;
  wide?: boolean;
  /** Stand to the side of the screen, so the room behind stays in view. */
  docked?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function Dialog({ kicker, title, wide, docked, onClose, children }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className={`dialog-backdrop${docked ? ' docked' : ''}`} onClick={onClose} role="presentation">
      <section
        className={`dialog ${wide ? 'wide' : ''}${docked ? ' docked' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog-head">
          <div>
            {kicker && <span className="brief-kicker">{kicker}</span>}
            <h2>{title}</h2>
          </div>
          <button className="ghost" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </section>
    </div>
  );
}
