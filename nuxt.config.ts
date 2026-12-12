// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/main.css'],
  runtimeConfig: {
    // Server-only. Set NUXT_OPENFDA_API_KEY at runtime; it never reaches the browser.
    openfdaApiKey: ''
  },
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY'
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
