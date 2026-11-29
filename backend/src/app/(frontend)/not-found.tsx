import Link from 'next/link'

import { SearchBar } from '@/components/SearchBar'

export default function NotFound() {
  return (
    <div className="container not-found">
      <h1>Page not found</h1>
      <p>
        The page may have moved, or the link may be mistyped. Search for what you need or start from
        a section.
      </p>
      <SearchBar id="nf-q" placeholder="Search articles, guides and terms" />
      <ul className="tag-list">
        <li>
          <Link href="/">Home</Link>
        </li>
        <li>
          <Link href="/news">News</Link>
        </li>
        <li>
          <Link href="/resources">Research and guides</Link>
        </li>
        <li>
          <Link href="/topics">All topics</Link>
        </li>
        <li>
          <Link href="/contact">Report a broken link</Link>
        </li>
      </ul>
    </div>
  )
}
