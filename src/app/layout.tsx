import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import Script from 'next/script'
import './globals.css'
import { Providers } from '@/components/providers'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.fabbclothing.com'),
  title: 'Fabb booking',
  description: 'Internal rental operations for inventory, bookings, customers, finance and staff.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Fabb booking',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Fabb booking' },
  authors: [{ name: 'Fabb Team' }],
  icons: {
    icon: [
      { url: '/brand/fabb-booking-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/fabb-booking-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/brand/fabb-booking-apple-touch-v2.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Fabb booking',
    description: 'Internal rental operations platform.',
    url: 'https://www.fabbclothing.com',
    siteName: 'Fabb booking',
    images: [
      {
        url: '/brand/fabb-booking-social.png',
        width: 1200,
        height: 630,
        alt: 'Fabb booking logo',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fabb booking',
    description: 'Internal rental operations platform.',
    images: ['/brand/fabb-booking-social.png'],
  },
}

// Staff use this like an app: no pinch or double-tap zoom, and no jump when a field is focused.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning={true}>
      <head>
        <Script
          id="theme-script"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                try {
                  var t = 'light';
                  var prefs = localStorage.getItem('fabb_display_prefs');
                  if (prefs) {
                    var parsed = JSON.parse(prefs);
                    if (parsed.theme) t = parsed.theme;
                  } else {
                    t = localStorage.getItem('theme') || 'light';
                  }
                  if (t === 'system') {
                    t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  if (t === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch(e){}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

