import type { ReactNode } from 'react';

const styles = {
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

/** A message box. role="alert" makes screen readers announce it as soon as it appears. */
export function Alert({ kind = 'error', children }: { kind?: keyof typeof styles; children: ReactNode }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${styles[kind]}`}>
      {children}
    </p>
  );
}
