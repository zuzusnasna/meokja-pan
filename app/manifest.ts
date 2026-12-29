import type { MetadataRoute } from 'next'
import { LINE } from '@/lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '먹자판',
    short_name: '먹자판',
    description: LINE,
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    background_color: '#1d4a3a',
    theme_color: '#1d4a3a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
