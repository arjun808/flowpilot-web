import type { Report, Page } from '../../types/workspace'
import { Card, Score } from '../../components/UI'
function Check({
  name,
  ok,
  value,
}: {
  name: string
  ok?: boolean
  value?: string | number
}) {
  return (
    <div className="line check">
      <div>
        {name}
        {value != null && <strong>{value}</strong>}
      </div>
      <span
        className={'pill ' + (ok == null ? '' : ok ? 'completed' : 'failed')}
      >
        {ok == null ? 'Unknown' : ok ? 'Pass' : 'Fail'}
      </span>
    </div>
  )
}
function PageChecks({ page: p }: { page: Page }) {
  const s = p.seo,
    a = p.accessibility,
    ms = p.performance?.responseTimeMs
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div>
        <h3>Performance & security</h3>
        {p.performance?.pageSizeBytes != null && (
          <div className="line check">
            HTML size
            <strong>
              {(p.performance.pageSizeBytes / 1024).toFixed(1)} KiB ·{' '}
              {p.performance.pageSizeBytes.toLocaleString()} bytes
            </strong>
          </div>
        )}
        <Check
          name="Response time ≤ 2 seconds"
          value={ms == null ? undefined : ms + ' ms'}
          ok={ms == null ? undefined : ms <= 2000}
        />
        <Check name="HTTPS" ok={p.security?.https} />
        <h3>Accessibility</h3>
        <Check
          name="Images without alt text"
          value={a?.imagesWithoutAlt}
          ok={
            a?.imagesWithoutAlt == null ? undefined : a.imagesWithoutAlt === 0
          }
        />
        <Check
          name="Unlabeled inputs"
          value={a?.unlabeledInputs}
          ok={a?.unlabeledInputs == null ? undefined : a.unlabeledInputs === 0}
        />
        <Check name="Page language" ok={a?.hasLanguage} />
      </div>
      <div>
        <h3>Search optimization</h3>
        {s?.headingCount != null && (
          <div className="line check">
            Headings (H1–H6)<strong>{s.headingCount}</strong>
          </div>
        )}
        <Check
          name="Title"
          value={s?.title}
          ok={s?.title == null ? undefined : !!s.title}
        />
        <Check
          name="Description"
          value={s?.description}
          ok={s?.description == null ? undefined : !!s.description}
        />
        <Check
          name="Exactly one H1"
          value={s?.h1Count}
          ok={s?.h1Count == null ? undefined : s.h1Count === 1}
        />
        <Check name="Canonical URL" ok={s?.hasCanonical} />
        <Check name="Structured data" ok={s?.hasStructuredData} />
      </div>
    </div>
  )
}
export function ReportView({ report: r }: { report: Report }) {
  return (
    <>
      {r.categoryScores && (
        <Card>
          <h2>Category scores</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Object.entries(r.categoryScores).map(([category, value]) => (
              <div key={category} className="grid justify-items-center gap-2">
                <Score value={value} />
                <strong className="capitalize">
                  {category === 'seo' ? 'SEO' : category}
                </strong>
              </div>
            ))}
          </div>
          <p>
            Each score shows the percentage of checks passed. The overall score
            counts all checks equally.
          </p>
        </Card>
      )}
      {r.issues && (
        <Card>
          <h2>Issues found · {r.issues.length}</h2>
          {r.issues.length === 0 ? (
            <p>All measured checks passed.</p>
          ) : (
            Array.from(new Set(r.issues.map((i) => i.url ?? 'Site-wide'))).map(
              (url) => {
                const issues = r.issues?.filter(
                  (i) => (i.url ?? 'Site-wide') === url,
                )
                return (
                  <details key={url}>
                    <summary>
                      {url} ({issues?.length})
                    </summary>
                    {issues?.map((i, index) => (
                      <div className="check" key={i.code + index}>
                        <strong className="capitalize">
                          {i.category === 'seo' ? 'SEO' : i.category}
                        </strong>
                        {i.message}
                      </div>
                    ))}
                  </details>
                )
              },
            )
          )}
        </Card>
      )}
      <Card>
        <h2>Site checks</h2>
        <Check
          name="Robots.txt"
          ok={r.robots?.available}
          value={r.robots?.statusCode ?? undefined}
        />
        <Check
          name="Sitemap"
          ok={r.sitemap?.available}
          value={r.sitemap?.statusCode ?? undefined}
        />
        <Check
          name="Broken or unreachable links"
          value={r.failedLinks?.length}
          ok={r.failedLinks ? r.failedLinks.length === 0 : undefined}
        />
        {r.failedLinks?.map((l, i) => (
          <p key={i}>
            {l.url} · {l.reason}
          </p>
        ))}
      </Card>
      <Card>
        <h2>Crawled pages</h2>
        <p>
          Static HTML checks cover up to six pages. JavaScript rendering and
          full accessibility compliance are outside this audit.
        </p>
        {r.pages?.length
          ? r.pages.map((p, i) => (
              <details key={i} open={i === 0}>
                <summary>
                  {p.url ?? 'Page ' + (i + 1)} · HTTP {p.statusCode ?? '—'}
                </summary>
                <PageChecks page={p} />
              </details>
            ))
          : 'Page results unavailable.'}
      </Card>
    </>
  )
}
