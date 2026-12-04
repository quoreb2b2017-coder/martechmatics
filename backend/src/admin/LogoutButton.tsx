import Link from 'next/link'
import React from 'react'

import { AdminIcon } from './icons'

/** Always visible in the top bar, so logging out never needs the sidebar. */
export const LogoutButton = () => (
  <Link className="mm-logout" href="/admin/logout" prefetch={false} aria-label="Log out">
    <AdminIcon name="logout" />
    <span>Log out</span>
  </Link>
)
