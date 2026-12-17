import Navbar from "@/frontend/components/landing/Navbar";
import HeroSection from "@/frontend/components/landing/HeroSection";
import FeaturesSection from "@/frontend/components/landing/FeaturesSection";
import HowItWorksSection from "@/frontend/components/landing/HowItWorksSection";
import Footer from "@/frontend/components/landing/Footer";
import InteractiveNeuralVortex from "@/components/ui/interactive-neural-vortex-background";

export default function Home() {
  return (
    <>
      <InteractiveNeuralVortex appearOnScroll maxOpacity={0.14} />
      <Navbar />
      <main className="relative z-[1] flex-1">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
      </main>
      <div className="relative z-[1]">
        <Footer />
      </div>
    </>
  );
}
