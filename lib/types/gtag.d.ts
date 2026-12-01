export {}

// GA4 gtag.js — components/third-party/analytics-client.tsx 가 만든다. ID 가 없거나 수집을 거부하면 없다
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}
