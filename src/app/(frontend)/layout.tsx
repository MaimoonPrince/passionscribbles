import React from 'react'
import './globals.css'

import { fontVariables } from '@/lib/fonts'

export const metadata = {
  title: 'Passion Scribbles',
  description: 'Handwriting workbooks and classes in English, Tamil and Hindi, by Maimoon Prince, Chennai.',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" className={fontVariables}>
      <body>
        <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
      </body>
    </html>
  )
}
