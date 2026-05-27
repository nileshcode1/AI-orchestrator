import SiteShell from "../components/SiteShell";
import HowItWorksTimeline from "../components/HowItWorksTimeline";

export default function HowItWorks() {
  return (
    <SiteShell>
      <section style={{ marginTop: 24 }}>
        <HowItWorksTimeline />
      </section>
    </SiteShell>
  );
}
