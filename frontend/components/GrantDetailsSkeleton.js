export default function GrantDetailsSkeleton() {
  return (
    <>
      <section className="detail-hero skeleton-surface" aria-busy="true">
        <div className="skeleton-line skeleton-line--xs" />
        <div className="skeleton-line skeleton-line--xl" />
        <div className="skeleton-line skeleton-line--lg" />
        <div className="skeleton-meta-row">
          <span className="skeleton-pill" />
          <span className="skeleton-pill" />
          <span className="skeleton-pill" />
          <span className="skeleton-pill" />
        </div>
      </section>

      <section className="detail-grid" style={{ marginTop: 18 }}>
        <article className="detail-card skeleton-surface">
          <div className="skeleton-line skeleton-line--md" />
          <div className="skeleton-line skeleton-line--lg" />
          <div className="skeleton-line skeleton-line--lg" />
          <div className="skeleton-line skeleton-line--sm" />
          <div className="skeleton-list">
            <div className="skeleton-line skeleton-line--md" />
            <div className="skeleton-line skeleton-line--md" />
            <div className="skeleton-line skeleton-line--md" />
          </div>
        </article>

        <article className="detail-card skeleton-surface">
          <div className="skeleton-line skeleton-line--md" />
          <div className="skeleton-line skeleton-line--lg" />
          <div className="skeleton-line skeleton-line--lg" />
          <div className="skeleton-line skeleton-line--sm" />
          <div className="skeleton-list">
            <div className="skeleton-line skeleton-line--md" />
            <div className="skeleton-line skeleton-line--md" />
            <div className="skeleton-line skeleton-line--md" />
          </div>
          <div className="skeleton-cta">
            <span className="skeleton-pill skeleton-pill--wide" />
          </div>
        </article>
      </section>
    </>
  );
}
