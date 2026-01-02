import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'JHP Legacy Code Migration Accelerator V10',
  description: 'AI-Powered Conversion to Microsoft Fabric with Editable Prompts',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
