import { defineConfig } from 'vite'

const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
  "font-src data:", "connect-src 'none'", "form-action 'none'", "base-uri 'none'",
  "object-src 'none'", "frame-src 'none'", "worker-src 'none'",
].join('; ')

export default defineConfig({
  base: './',
  // Typing in a new writing system must never trigger a font request.
  build: { target: 'es2022', assetsInlineLimit: file => file.endsWith('.woff2') },
  plugins: [{
    name: 'jobguard-local-only',
    apply: 'build',
    transformIndexHtml() {
      return [{
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      }]
    },
  }],
})
