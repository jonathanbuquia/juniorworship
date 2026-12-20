export default function RailIcon({ type }) {
  if (type === 'brand') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 12c3.4-4 8.1-6 13-6v4l3-2.5L17 5v4c-4.7 0-8.2 1.2-11 3 2.8 1.8 6.3 3 11 3v4l3-2.5L17 14v4c-4.9 0-9.6-2-13-6Z" />
        <circle cx="9.25" cy="10" fill="currentColor" r="1" stroke="none" />
      </svg>
    )
  }

  if (type === 'profile') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5.5 19a7.5 7.5 0 0 1 13 0" />
      </svg>
    )
  }

  if (type === 'home') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4.5 11.5 12 5l7.5 6.5" />
        <path d="M7 10.5V19h10v-8.5" />
        <path d="M10 19v-5h4v5" />
      </svg>
    )
  }

  if (type === 'shop') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M7 9h10l-1 10H8L7 9Z" />
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0" />
      </svg>
    )
  }

  if (type === 'memory') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6.5 5.5h8a2 2 0 0 1 2 2v11l-4-2-4 2v-11a2 2 0 0 0-2-2Z" />
        <path d="M6.5 5.5h8" />
      </svg>
    )
  }

  if (type === 'program') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 3h6v3H9z" />
        <path d="M10 11h6M10 15h6M10 18h4" />
        <path d="M8 11h.01M8 15h.01M8 18h.01" />
      </svg>
    )
  }

  if (type === 'attendance') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 19.5H6A1.5 1.5 0 0 1 4.5 18V6A1.5 1.5 0 0 1 6 4.5Z" />
        <path d="M8 3v3" />
        <path d="M16 3v3" />
        <path d="M4.5 9h15" />
        <path d="m8 14 2 2 5-5" />
      </svg>
    )
  }

  if (type === 'game') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M8 6h8c2.4 0 3.5 1.7 4 4l1.3 6.2a2.2 2.2 0 0 1-3.8 2L15 15H9l-2.5 3.2a2.2 2.2 0 0 1-3.8-2L4 10c.5-2.3 1.6-4 4-4Z" />
        <path d="M6.5 10.5h4m-2-2v4M15 11.5h.1M17.5 9.5h.1" />
      </svg>
    )
  }

  if (type === 'word') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="m7 8 2.5 8 2.5-6 2.5 6L17 8" />
      </svg>
    )
  }

  if (type === 'books') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M5.5 5.5h6a3 3 0 0 1 3 3v10a3 3 0 0 0-3-3h-6v-10Z" />
        <path d="M18.5 5.5h-4a3 3 0 0 0-3 3v10a3 3 0 0 1 3-3h4v-10Z" />
        <path d="M8 9h2.5" />
        <path d="M8 12h2.5" />
        <path d="M15 9h1.5" />
        <path d="M15 12h1.5" />
      </svg>
    )
  }

  if (type === 'quiz') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M9.25 9a2.75 2.75 0 1 1 4.4 2.2c-.96.72-1.65 1.3-1.65 2.3" />
        <circle cx="12" cy="17.5" fill="currentColor" r="0.8" stroke="none" />
        <path d="M5.5 5.5h13v13h-13Z" />
      </svg>
    )
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M12 3.5 18.5 6v5.5c0 4.1-2.5 7.1-6.5 9-4-1.9-6.5-4.9-6.5-9V6L12 3.5Z" />
      <path d="M12 9v5" />
      <path d="M9.5 11.5H12" />
    </svg>
  )
}
