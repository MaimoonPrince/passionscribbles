'use client'

import { Printer } from 'lucide-react'

import { primaryButton } from '@/components/ui/button-styles'

// Opens the browser's print dialog (Print, or Save as PDF). Not printed itself.
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={primaryButton} onClick={() => window.print()}>
      <Printer aria-hidden="true" className="size-5" />
      {label}
    </button>
  )
}
