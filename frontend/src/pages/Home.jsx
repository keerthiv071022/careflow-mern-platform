import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Services from "../components/Services";
import FeaturedDoctors from "../components/FeaturedDoctors";
import HowItWorks from "../components/HowItWorks";
import QueueSection from "../components/QueueSection";
import Footer from "../components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <Services />
        <FeaturedDoctors />
        <HowItWorks />
        <QueueSection />
      </main>

      <Footer />
    </>
  );
}