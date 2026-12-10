"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import DashboardShowcase from "../components/DashboardShowcase";
import Comparison from "../components/Comparison";
import HowItWorks from "../components/HowItWorks";
import Pricing from "../components/Pricing";
import FAQ from "../components/FAQ";
import CtaBanner from "../components/CtaBanner";
import Footer from "../components/Footer";
import { ScrollReveal } from "../components/UIComponents";
import { readTheme, applyTheme } from "../lib/theme";

export default function Home() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Chiaro di default: solo themeChoice esplicito abilita il dark.
    // Ignora la vecchia chiave "theme" che forzava lo scuro.
    applyTheme(readTheme());
  }, []);

  const handleStart = () => {
    router.push("/register");
  };

  const handleScrollTo = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="landing-shell min-h-screen bg-white dark:bg-black">
      <Navbar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <Hero onStart={handleStart} onDiscover={() => handleScrollTo("demo")} />

      <DashboardShowcase />

      {/* Sei sezioni: hero, demo, funzioni, confronto, prezzi, FAQ (+ CTA).
          HowItWorks, Pricing e FAQ emettono gia' il proprio <section id=...>:
          il wrapper resta un div per non duplicare gli id. */}
      <ScrollReveal>
        <div>
          <HowItWorks />
        </div>
      </ScrollReveal>

      <ScrollReveal>
        <section id="comparison" className="landing-section">
          <Comparison />
        </section>
      </ScrollReveal>

      <ScrollReveal>
        <div>
          <Pricing />
        </div>
      </ScrollReveal>

      <ScrollReveal>
        <div>
          <FAQ />
        </div>
      </ScrollReveal>

      <CtaBanner />

      <Footer />
    </div>
  );
}
