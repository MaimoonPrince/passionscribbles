import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

import { noindexHeaders, orderPageHeaders, securityHeaders, staffPageHeaders, vercelAppHost } from './src/lib/security-headers'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // `pnpm dev` only: lets a phone on the same Wi-Fi load the dev scripts from this laptop
  // (http://192.168.1.4:3000). No effect on production builds.
  allowedDevOrigins: ['192.168.1.4'],
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/:path*', has: [{ type: 'host', value: vercelAppHost }], headers: noindexHeaders },
      { source: '/:lang(en|ta|hi)/order/:path*', headers: orderPageHeaders },
      { source: '/:lang(en|ta|hi)/staff/:path*', headers: staffPageHeaders },
    ]
  },
  // The temporary /shop pages became /workbooks in R3 (docs/05 section 6.3). permanent → 308.
  async redirects() {
    return [
      { source: '/:lang(en|ta|hi)/shop/:slug', destination: '/:lang/workbooks/:slug', permanent: true },
      { source: '/shop/:slug', destination: '/en/workbooks/:slug', permanent: true },
    ]
  },
  poweredByHeader: false,
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })

// Payload asks every page's browser for its light or dark setting with Critical-CH, which makes Chrome
// drop its first request and send it again (about 0.6 s on a slow phone, D-070). Only the admin uses the answer.
const allHeaders = config.headers!
config.headers = async () =>
  (await allHeaders()).map((rule) => (rule.headers.some((h) => h.key === 'Critical-CH') ? { ...rule, source: '/admin/:path*' } : rule))

export default config
