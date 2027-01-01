export function SubscriptionSkeleton() {
  return (
    <div
      className="fp-sub-card"
      role="status"
      aria-label="Loading current subscription"
    >
      <div className="fp-sub-card__top">
        <div style={{ flex: 1, minWidth: 200, display: 'grid', gap: 10 }}>
          <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: 120 }} />
          <div className="fp-skeleton fp-skeleton--title" style={{ width: 180 }} />
        </div>
        <div className="fp-skeleton fp-skeleton--btn" style={{ width: 160 }} />
      </div>

      <div className="fp-sub-card__limits">
        <div className="fp-skeleton fp-skeleton--tile" />
        <div className="fp-skeleton fp-skeleton--tile" />
        <div className="fp-skeleton fp-skeleton--tile" />
        <div className="fp-skeleton fp-skeleton--tile" />
      </div>
    </div>
  )
}

export function PlansGridSkeleton() {
  return (
    <div
      className="fp-plans-grid"
      role="status"
      aria-label="Loading available plans"
    >
      {[0, 1, 2].map((index) => (
        <div key={index} className="fp-plan-card" style={{ gap: 14 }}>
          <div className="fp-skeleton fp-skeleton--line" style={{ width: '45%' }} />
          <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: '85%' }} />
          <div className="fp-skeleton fp-skeleton--price" />
          <div style={{ display: 'grid', gap: 10, margin: '8px 0 16px' }}>
            <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: '78%' }} />
            <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: '68%' }} />
            <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: '72%' }} />
            <div className="fp-skeleton fp-skeleton--line-sm" style={{ width: '60%' }} />
          </div>
          <div className="fp-skeleton fp-skeleton--btn" />
        </div>
      ))}
    </div>
  )
}
