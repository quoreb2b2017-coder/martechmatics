import React from 'react'

export const BeforeLogin = () => (
  <div className="mm-login-head">
    <h1>Sign in to the newsroom</h1>
    <p>Use your MartechMatics staff account.</p>
  </div>
)

export const AfterLogin = () => (
  <p className="mm-login-foot">
    Staff only. Accounts lock for 15 minutes after five failed attempts, and sessions end after two
    hours without activity.
  </p>
)
