// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/main.css'],
  runtimeConfig: {
    // Server-only. Set NUXT_OPENFDA_API_KEY at runtime; it never reaches the browser.
    openfdaApiKey: ''
  },
  // Pages get their Content-Security-Policy from server/plugins/csp.ts, which hashes
  // the inline scripts Nuxt adds to each page.
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        'Cross-Origin-Opener-Policy': 'same-origin'
      }
    },
    '/api/**': {
      headers: {
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
      }
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'MedSafe Info - Medication safety',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Official FDA drug-label safety information. Not medical advice.' }
      ]
    }
  }
})
