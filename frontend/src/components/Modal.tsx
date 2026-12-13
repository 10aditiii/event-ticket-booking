import { useEffect, useId, type FormEvent, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  /** Give this to make the dialog a form (Enter submits it). */
  onSubmit?: (event: FormEvent) => void;
  children: ReactNode;
}

const panelClass = 'w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl';

/**
 * The shell shared by every dialog: dimmed backdrop, role="dialog" named by its
 * title (so screen readers announce it), and Escape to close.
 */
export function Modal({ title, onClose, onSubmit, children }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const dialogProps = { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, className: panelClass } as const;
  const content = (
    <>
      <h2 id={titleId} className="text-xl font-bold text-slate-900">
        {title}
      </h2>
      {children}
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      {onSubmit ? (
        <form {...dialogProps} onSubmit={onSubmit}>
          {content}
        </form>
      ) : (
        <div {...dialogProps}>{content}</div>
      )}
    </div>
  );
}

/** The right-aligned row of buttons at the bottom of a dialog. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2">{children}</div>;
}
