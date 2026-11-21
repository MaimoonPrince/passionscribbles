'use client'

import { useSyncExternalStore } from 'react'

import { BAG_EVENT, readBag } from '@/lib/bag/browser'

const subscribe = (onChange: () => void) => {
  window.addEventListener(BAG_EVENT, onChange)
  return () => window.removeEventListener(BAG_EVENT, onChange)
}
const itemsInBag = () => readBag().reduce((n, l) => n + l.quantity, 0)

// The number on the header's bag button. Read from the cookie in the browser, so pages stay static;
// the server render shows 0 and the real count appears as the page wakes up.
export function BagCount({ label }: { label: string }) {
  const count = useSyncExternalStore(subscribe, itemsInBag, () => 0)
  return (
    <>
      {count}
      <span className="sr-only"> {label}</span>
    </>
  )
}
