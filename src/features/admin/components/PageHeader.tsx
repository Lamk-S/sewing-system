import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-foreground">{title}</h1>
        {subtitle ? <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}

interface SectionTitleProps {
  title: string;
  aside?: ReactNode;
  as?: 'h2' | 'h3';
}

export function SectionTitle({ title, aside, as: Tag = 'h2' }: SectionTitleProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-2 border-foreground pb-2">
      <Tag className="text-base font-semibold text-foreground">{title}</Tag>
      {aside ? <div className="text-sm text-muted-foreground">{aside}</div> : null}
    </div>
  );
}