import styles from "../pages/find/styles.module.css";

const skeletonItems = Array.from({ length: 6 });

export default function FindGrantsSkeleton() {
  return (
    <>
      {skeletonItems.map((_, index) => (
        <div key={index} className={styles.skeletonCard} aria-hidden="true">
          <div className={styles.skeletonTopRow}>
            <div className={styles.skeletonCircle} />
            <div className={styles.skeletonMeta}>
              <div className={styles.skeletonLine} data-size="sm" />
              <div className={styles.skeletonLine} data-size="xs" />
            </div>
            <div className={styles.skeletonIcon} />
          </div>
          <div className={styles.skeletonLine} data-size="md" />
          <div className={styles.skeletonLine} data-size="lg" />
          <div className={styles.skeletonMetaRow}>
            <div className={styles.skeletonPill} />
            <div className={styles.skeletonPill} />
            <div className={styles.skeletonPill} />
          </div>
          <div className={styles.skeletonFooter}>
            <div className={styles.skeletonPill} data-size="sm" />
            <div className={styles.skeletonLink} />
          </div>
        </div>
      ))}
    </>
  );
}
