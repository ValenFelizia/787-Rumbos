/**
 * app/page.tsx — Compositor de la página de inicio (`/`).
 *
 * Ensambla las secciones en orden. Cada sección vive en `components/sections/`.
 * Motion estratégico vive en el Hero (CSS), no en reveals por sección.
 */
import { Navbar } from "@/components/sections/Navbar";
import { Hero } from "@/components/sections/Hero";
import { TrustBar } from "@/components/sections/TrustBar";
import { PartnersMarquee } from "@/components/sections/PartnersMarquee";
import { AboutUs } from "@/components/sections/AboutUs";
import { InstagramFeed } from "@/components/sections/InstagramFeed";
import { RumboSelector } from "@/components/sections/RumboSelector";
import { FeaturedDestinations } from "@/components/sections/FeaturedDestinations";
import { SpecialPromo } from "@/components/sections/SpecialPromo";
import { Services } from "@/components/sections/Services";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { CTASection } from "@/components/sections/CTASection";
import { Footer } from "@/components/sections/Footer";
import { getFeaturedPromo } from "@/lib/catalog/promo";
import { getFeaturedDestinationCards } from "@/lib/catalog/repository";

export default async function Home() {
  const [featuredCards, promo] = await Promise.all([
    getFeaturedDestinationCards(),
    getFeaturedPromo(),
  ]);

  return (
    <main className="min-h-screen bg-[#f9f9f9] text-[#0b4058]">
      <SpecialPromo promo={promo} />
      <Navbar isHome />
      <Hero />
      <TrustBar />
      <AboutUs />
      <PartnersMarquee />
      <RumboSelector />
      <FeaturedDestinations cards={featuredCards} />
      <Testimonials />
      <Services />
      <InstagramFeed />
      <FAQ />
      <CTASection />
      <Footer />
    </main>
  );
}
