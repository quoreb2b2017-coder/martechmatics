import React from 'react'

export const Icon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-label="MartechMatics" role="img">
    <rect x="2" y="3" width="15" height="5" rx="2" fill="#2b3bd6" />
    <rect x="6" y="10" width="16" height="5" rx="2" fill="#8c98ff" />
    <rect x="3" y="17" width="11" height="5" rx="2" fill="#4cc3c8" />
  </svg>
)

export const Logo = () => (
  <div className="mm-logo">
    <Icon />
    <span>MartechMatics</span>
  </div>
)
