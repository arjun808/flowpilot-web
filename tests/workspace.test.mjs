import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { getSafeRedirectPath } from '../src/features/auth/services/redirect.ts'
import {
  formatPriority,
  formatAuditInterval,
} from '../src/features/billing/services/formatters.ts'

let server
let renderReport
before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
  })
  const { ReportView } = await server.ssrLoadModule(
    '/src/features/audits/Report.tsx',
  )
  renderReport = (report) =>
    renderToStaticMarkup(createElement(ReportView, { report }))
})
after(async () => {
  await server?.close()
})
test('renders measured HTML size, scores, headings and escaped issue text', () => {
  const html = renderReport({
    pages: [
      {
        url: 'https://example.org',
        performance: { pageSizeBytes: 2048 },
        seo: { headingCount: 4 },
      },
    ],
    categoryScores: { performance: 0, seo: 88 },
    issues: [
      {
        category: 'seo',
        code: 'TITLE',
        message: '<script>title</script>',
        url: null,
      },
    ],
  })
  for (const expected of [
    '2.0 KiB',
    'Headings',
    '88 out of 100',
    '0 out of 100',
    'Site-wide',
    '&lt;script&gt;',
  ])
    assert.ok(html.includes(expected), expected)
  assert.ok(!html.includes('<script>'))
})
test('old reports never invent issues, scores or sizes', () => {
  const html = renderReport({ pages: [{}] })
  assert.match(html, /Unknown/)
  assert.doesNotMatch(html, /Category scores|Issues found|HTML size/)
})
test('zero issues is distinct from missing measurements', () => {
  assert.match(renderReport({ issues: [] }), /All measured checks passed/)
})
test('website detail links survive authentication but external redirects do not', () => {
  assert.equal(getSafeRedirectPath('/websites/abc'), '/websites/abc')
  for (const path of ['//host', 'https://host', '/login'])
    assert.equal(getSafeRedirectPath(path), '/dashboard')
})
test('billing labels reflect the worker queue and plan intervals', () => {
  assert.equal(formatPriority(1), 'High')
  assert.equal(formatPriority(10), 'Standard')
  assert.equal(formatAuditInterval(15), 'Every 15 minutes')
})
