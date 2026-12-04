import React from 'react'

/** Line icons for the sidebar, dashboard and header. */
const PATHS = {
  home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z',
  spark: 'M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9zM19 16v5M16.5 18.5h5',
  check: 'M4 12.5 9.5 18 20 6.5',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  logout: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',
  site: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 9h.01',
  people:
    'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4.5a3.5 3.5 0 010 6M18 14.5c2.5.8 4 2.7 4 5.5',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  alert: 'M12 4l9.5 16h-19zM12 10v4M12 17h.01',
} as const

export type IconName = keyof typeof PATHS

export const AdminIcon = ({ name }: { name: IconName }) => (
  <svg
    className="mm-icon"
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
)
