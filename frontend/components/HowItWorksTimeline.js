import styles from "./HowItWorksTimeline.module.css";

export default function HowItWorksTimeline() {
  const steps = [
    {
      title: "Enter your details",
      text: "Tell us about your mission, focus areas, and eligibility once.",
    },
    {
      title: "We match grants",
      text: "Our engine surfaces opportunities that fit your work and stage.",
    },
    {
      title: "Get alerts",
      text: "Stay updated on relevant opportunities and approaching deadlines.",
    },
    {
      title: "Apply with confidence",
      text: "Move to the official source with everything you need in hand.",
    },
  ];

  return (
    <>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>HOW IT WORKS</span>
        <h1 className={styles.title}>
          Four simple steps from <br className={styles.mobileBreak} />
          <span className={styles.italic}>discovery to application.</span>
        </h1>
        <p className={styles.subtitle}>
          A guided path that takes you from a blank profile to a submitted,
          well- matched grant application.
        </p>
      </section>

      <section className={styles.section}>
        <div className={styles.rail}></div>
        <div className={styles.grid}>
          {steps.map((step, index) => (
            <div key={index} className={styles.step}>
              <div className={styles.marker}>{index + 1}</div>
              <article className={styles.card}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
