import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'OKR App',
  description: 'Multi-tenant OKR tracking application',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
