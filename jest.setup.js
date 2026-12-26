import '@testing-library/jest-dom'
import { configure } from '@testing-library/dom'
import 'jest-axe/extend-expect'

// jest worker process listener cap 풀기 — Next.js 14 unhandled-rejection
// polyfill 이 worker 모듈 reload 시 internal queue 에 listener 누적해
// stack overflow 유발하는 호환성 문제 회피용 (asca-test-suite-debt α).
process.setMaxListeners(0)

// findBy*/waitFor give up after 1s by default. Non-Korean locale tables load through a
// dynamic import, which can take longer on a busy machine and leaves the page in Korean.
// Keep this below Jest's 5s test timeout so a real failure still prints the DOM.
configure({ asyncUtilTimeout: 4000 })

// Load test environment variables
import { config } from 'dotenv'
import path from 'path'

config({ path: path.resolve(process.cwd(), '.env.test') })

// Test env placeholders — schema 통과용. 실제 값은 .env.test에서 override.
// CI에서 .env.test 부재 시에도 lib/config/env.ts validateEnv() 통과 보장.
const TEST_ENV_DEFAULTS = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/asca_test',
  NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key-' + 'x'.repeat(64),
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-' + 'x'.repeat(64),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_' + 'x'.repeat(40),
  CLERK_SECRET_KEY: 'sk_test_' + 'x'.repeat(40),
}
for (const [key, value] of Object.entries(TEST_ENV_DEFAULTS)) {
  process.env[key] = process.env[key] ?? value
}

// Polyfill crypto.randomUUID for jsdom environment (pg-mem requires it)
if (
  typeof globalThis.crypto === 'undefined' ||
  typeof globalThis.crypto.randomUUID === 'undefined'
) {
  const nodeCrypto = require('crypto')
  if (!globalThis.crypto) {
    globalThis.crypto = nodeCrypto.webcrypto || {}
  }
  if (!globalThis.crypto.randomUUID) {
    globalThis.crypto.randomUUID = () => nodeCrypto.randomUUID()
  }
}

// jsdom doesn't provide Node.js timer APIs used by SSE/realtime code.
if (typeof globalThis.setImmediate === 'undefined') {
  globalThis.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args)
}
if (typeof globalThis.clearImmediate === 'undefined') {
  globalThis.clearImmediate = id => clearTimeout(id)
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/test-path',
  useSearchParams: () => new URLSearchParams(),
}))

// Mock Next.js Image component
// Strip next/image-only props so React does not warn about unknown <img> attributes.
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({
    fill: _fill,
    priority: _priority,
    preload: _preload,
    unoptimized: _unoptimized,
    quality: _quality,
    placeholder: _placeholder,
    blurDataURL: _blurDataURL,
    loader: _loader,
    overrideSrc: _overrideSrc,
    onLoadingComplete: _onLoadingComplete,
    ...props
  }) => {
    const React = require('react')
    return React.createElement('img', props)
  },
}))

// @clerk/backend는 ESM-only + babel regex transform 충돌. test에서는 mock 사용.
// 실 Clerk 동작은 production 또는 e2e에서 검증.
jest.mock('@clerk/nextjs/server', () => ({
  auth: jest.fn().mockResolvedValue({ userId: null }),
  currentUser: jest.fn().mockResolvedValue(null),
  clerkClient: { users: { getUser: jest.fn() } },
}))

// Server identity is mocked at its application boundary. Dedicated account and
// cookie tests exercise the native SDK-facing layer without external services.
jest.mock('@/lib/auth/server', () => ({
  auth: jest.fn().mockResolvedValue({ userId: null, account: null }),
  getAccount: jest.fn().mockResolvedValue(null),
}))

// Mock performance API (only in browser environment)
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'performance', {
    value: {
      now: jest.fn(() => Date.now()),
      getEntriesByType: jest.fn(() => []),
      mark: jest.fn(),
      measure: jest.fn(),
      memory: {
        usedJSHeapSize: 1000000,
        totalJSHeapSize: 2000000,
        jsHeapSizeLimit: 4000000,
      },
    },
    writable: true,
  })

  // Mock IntersectionObserver
  global.IntersectionObserver = jest.fn().mockImplementation(callback => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }))

  // Mock ResizeObserver
  global.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }))
}

// Mock Web Vitals
jest.mock('web-vitals', () => ({
  getCLS: jest.fn(),
  getFCP: jest.fn(),
  getFID: jest.fn(),
  getLCP: jest.fn(),
  getTTFB: jest.fn(),
}))

// Database mocks will be defined in individual test files as needed

// Suppress console warnings in tests (only in browser environment)
if (typeof window !== 'undefined') {
  const originalConsoleWarn = console.warn
  beforeAll(() => {
    console.warn = (...args) => {
      if (typeof args[0] === 'string' && args[0].includes('React does not recognize')) {
        return
      }
      originalConsoleWarn.call(console, ...args)
    }
  })

  afterAll(() => {
    console.warn = originalConsoleWarn
  })
}

// 화면 언어는 주소가 정한다(lib/i18n/testing.ts setTestLanguage). 테스트마다 한국어 주소·언어 쿠키를 되돌린다
if (typeof window !== 'undefined') {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    document.cookie = 'asca-lang=; path=/; max-age=0'
  })
}
