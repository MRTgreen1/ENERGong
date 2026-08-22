import type { ReactNode } from "react"

interface PageHeadProps {
  eyebrow: string
  title: ReactNode
  sub?: ReactNode
  action?: ReactNode
}

export function PageHead({ eyebrow, title, sub, action }: PageHeadProps) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
          {eyebrow}
        </p>
        <div className="mt-2 font-display text-3xl font-extrabold leading-[0.95] tracking-tight md:text-4xl">
          {title}
        </div>
        {sub && (
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">{sub}</p>
        )}
      </div>
      {action}
    </div>
  )
}
