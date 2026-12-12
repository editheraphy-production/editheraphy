import { isMockAiEditEnabled } from "@/lib/mock-ai-edit";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { Services } from "@/components/Services";
import { BeforeAfterSection } from "@/components/BeforeAfterSection";
import { PortfolioGallery } from "@/components/PortfolioGallery";
import { PartnerSpotlight } from "@/components/home/PartnerSpotlight";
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
        <HowItWorks />
        <BeforeAfterSection />
        <PortfolioGallery />
        <PartnerSpotlight />
        <Services />
        <FAQ />
        <GetStarted />
        <TryTheEditor testMode={isMockAiEditEnabled()} />
      </main>
      <Footer />
    </>
  );
}
