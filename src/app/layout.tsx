import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import MainLayout from '@/components/layout/MainLayout'
import SessionProvider from '@/components/providers/SessionProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/toaster'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Tool Shed - Community Tool Sharing',
  description:
    'Share tools with your community. Borrow what you need, lend what you have.',
  keywords: [
    'tool sharing',
    'community',
    'sustainability',
    'neighborhood',
    'tools',
  ],
  authors: [{ name: 'Tool Shed Team' }],
  openGraph: {
    title: 'Tool Shed - Community Tool Sharing',
    description:
      'Share tools with your community. Borrow what you need, lend what you have.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SessionProvider>
          <TooltipProvider>
            <MainLayout>{children}</MainLayout>
            <Toaster />
          </TooltipProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
