import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { I18nProvider } from '@/lib/i18n'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Afkar Al Barmajah — We Build the Systems Behind Modern Businesses',
  description:
    'Afkar Al Barmajah modernizes businesses through custom software, infrastructure, automation, and AI-assisted operational systems. We build the digital infrastructure of modern businesses.',
  generator: 'v0.app',
  keywords: [
    'Afkar Al Barmajah',
    'أفكار البرمجة',
    'enterprise software',
    'business modernization',
    'automation',
    'ERP',
    'CRM',
    'infrastructure',
    'AI workflows',
  ],
  openGraph: {
    title: 'Afkar Al Barmajah',
    description: 'We build the systems behind modern businesses.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#050505',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} bg-background`}
    >
      <body className="font-sans antialiased bg-background text-foreground">
        <I18nProvider>{children}</I18nProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
