import "./landing.css";
import Navbar from "./navbar";
import HeroSection from "./hero-section";
import LandingMotion from "./landing-motion";
import {
  AboutSection,
  ActionCtaSection,
  Footer,
  RolesGallerySection,
  VisionAndStatsSection,
  WorkflowAndServicesSection,
} from "./static-sections";

export default function LandingPage() {
  return (
    <div className="landing-page">
      <a className="landing-skip-link" href="#konten">
        Lewati ke konten utama
      </a>
      <Navbar />
      <main id="konten">
        <HeroSection />
        <AboutSection />
        <WorkflowAndServicesSection />
        <VisionAndStatsSection />
        <RolesGallerySection />
        <ActionCtaSection />
      </main>
      <Footer />
      <LandingMotion />
    </div>
  );
}
