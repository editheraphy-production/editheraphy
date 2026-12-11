import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { StatsStrip } from "@/components/StatsStrip";
import { TrustBadges } from "@/components/home/TrustBadges";
import { HowItWorks } from "@/components/HowItWorks";
import { Services } from "@/components/Services";
import { BeforeAfterSection } from "@/components/BeforeAfterSection";
import { PortfolioGallery } from "@/components/PortfolioGallery";
import { PartnerSpotlight } from "@/components/home/PartnerSpotlight";
import { Testimonials } from "@/components/Testimonials";
import { FAQ } from "@/components/FAQ";
import { TryTheEditor } from "@/components/TryTheEditor";
import { GetStarted } from "@/components/GetStarted";
import { Footer } from "@/components/Footer";

export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <StatsStrip />
        <TrustBadges />
        <HowItWorks />
        <Services />
        <BeforeAfterSection />
        <PortfolioGallery />
        <PartnerSpotlight />
        <Testimonials />
        <TryTheEditor />
        <FAQ />
        <GetStarted />
      </main>
      <Footer />
    </>
  );
}
