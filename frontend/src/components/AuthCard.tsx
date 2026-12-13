import type { FormEvent, ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  subtitle: string;
  onSubmit: (event: FormEvent) => void;
  children: ReactNode;
  footer: ReactNode;
}

/** The centred card shared by the login and register pages. */
export function AuthCard({ title, subtitle, onSubmit, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-100">
        <div className="text-center">
          <div className="text-4xl" aria-hidden="true">🎟️</div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
        <p className="text-center text-sm text-slate-500">{footer}</p>
      </form>
    </div>
  );
}
