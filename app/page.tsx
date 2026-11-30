import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import ComesToYou from "@/components/ComesToYou";
import MeetAaronTeaser from "@/components/MeetAaronTeaser";
import Services from "@/components/Services";
import RegionalStory from "@/components/RegionalStory";
import Testimonials from "@/components/Testimonials";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <Hero />
        <ComesToYou />
        <RegionalStory />
        <Services />
        <MeetAaronTeaser />
        <Testimonials />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
