import type { SVGProps } from 'react'

const base = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
}

export const SearchIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

export const MenuIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)

export const CloseIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

/** The stack glyph: four layers, each in its layer color. */
export const StackGlyph = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 28 28"
    aria-hidden
    focusable={false}
    {...props}
  >
    <rect
      x="2"
      y="2"
      width="24"
      height="4.5"
      rx="1.5"
      style={{ fill: 'var(--layer-intelligence)' }}
    />
    <rect
      x="2"
      y="8.5"
      width="20"
      height="4.5"
      rx="1.5"
      style={{ fill: 'var(--layer-activation)' }}
    />
    <rect
      x="2"
      y="15"
      width="24"
      height="4.5"
      rx="1.5"
      style={{ fill: 'var(--layer-orchestration)' }}
    />
    <rect x="2" y="21.5" width="16" height="4.5" rx="1.5" style={{ fill: 'var(--layer-data)' }} />
  </svg>
)
