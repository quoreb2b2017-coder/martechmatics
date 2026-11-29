import type { ReactNode } from 'react'

/** Remounts on every navigation so the new route eases in. Header and footer stay put. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="route-enter">{children}</div>
}
