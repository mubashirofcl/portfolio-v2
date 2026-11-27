"use client";

import React from "react";
import { motion } from "framer-motion";
import { MapPin, GraduationCap, Code2, Briefcase, Building2, Globe, type LucideIcon } from "lucide-react";
import LinkPreview from "./LinkPreview";
import TurntableCarousel from "./TurntableCarousel";

/** Info card design size in carousel stage px (the ring scales it to the frame). */
const CARD = { w: 190, h: 250 };

interface InfoItem {
  label: string;
  value: string;
  icon: LucideIcon;
}

const infoCards: InfoItem[] = [
  { label: "Location", value: "Wayanad, Kerala (Relocation Open)", icon: MapPin },
  { label: "Current Role", value: "MERN & AI Mentor at HACA", icon: Briefcase },
  { label: "Degree", value: "BCA — University of Calicut", icon: GraduationCap },
  { label: "Studio", value: "Orvyn Labs (Founder)", icon: Building2 },
  { label: "Live Platforms", value: "BIG4 & Azura Resorts", icon: Globe },
  { label: "Core Focus", value: "Full Stack MERN & AI Systems", icon: Code2 },
];

/** One info card, laid out at CARD size in the portfolio card style. */
function InfoCard({ label, value, icon: Icon, index, total }: InfoItem & { index: number; total: number }) {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-gradient-to-b from-[#171717] to-[#0c0c0c] p-5">
      {/* Indigo bloom, hairline border and top edge */}
      <div className="pointer-events-none absolute -bottom-16 -right-16 h-40 w-40 rounded-full bg-accent-highlight/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 rounded-[18px] border border-white/[0.07]" />
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-accent-highlight/70 to-transparent" />

      <div className="relative flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-highlight/30 bg-accent-highlight/10 text-accent-highlight">
          <Icon size={18} strokeWidth={1.75} />
        </span>
        <span className="font-display text-sm tracking-[0.2em] text-[#4a4a4a]">
          {String(index + 1).padStart(2, "0")}
          <span className="text-[#2e2e2e]">/{String(total).padStart(2, "0")}</span>
        </span>
      </div>

      <div className="relative mt-auto">
        <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-accent-highlight">{label}</span>
        <div className="my-3 h-px w-10 bg-gradient-to-r from-accent-highlight/80 to-transparent" />
        <p className="text-[17px] font-semibold leading-snug tracking-wide text-[#f0f0f0]">{value}</p>
      </div>
    </div>
  );
}

export default function AboutMe() {

  const socialLinks = [
    { name: "GitHub", url: "https://github.com/mubashirofcl", handle: "github.com/mubashirofcl" },
    { name: "LinkedIn", url: "https://linkedin.com/in/mubashirpp", handle: "linkedin.com/in/mubashirpp" },
    { name: "Email", url: "mailto:mubashirppofcl@gmail.com", handle: "mubashirppofcl@gmail.com" },
  ];

  return (
    <section id="about" className="bg-transparent py-[120px] px-6 sm:px-12 lg:px-24 border-b border-[#1f1f1f] relative z-20">
      <div className="max-w-7xl mx-auto">
        
        {/* Section Title */}
        <div className="mb-16">
          <span className="text-[10px] tracking-[0.25em] text-accent-highlight uppercase font-bold font-sans block mb-3">
            01 / PROFILE
          </span>
          <h2 className="text-4xl sm:text-5xl font-display text-[#f0f0f0] tracking-wider leading-none uppercase select-none">
            About Me
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* LEFT SIDE: Narrative text blocks (7 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="lg:col-span-7 flex flex-col gap-6 text-sm sm:text-base text-[#888888] font-sans font-normal leading-relaxed text-left"
          >
            <p className="text-[#f0f0f0] font-medium text-base sm:text-lg">
              Hi, I&apos;m Mubashir PP! I&apos;m a Full Stack MERN Developer and AI Engineering Mentor at HACA, Calicut, and the founder of Orvyn Labs, based in Wayanad, Kerala (open to relocation).
            </p>
            <p>
              I specialize in architecting production-grade server-side systems, responsive Next.js and React frontends, and intelligent AI pipelines. My technical background spans Node.js, Express.js, MongoDB and PostgreSQL schema design, microservices patterns, Docker containerization, and AWS cloud deployments with automated CI/CD.
            </p>
            <p>
              Through Orvyn Labs, I build and maintain live client platforms including BIG4 Tiles &amp; Sanitary (big4.co.in) and Azura Resorts (azuraresorts.in). I actively engineer RAG pipelines with the Google Gemini API, Groq (Llama 3.3), and vector search, while guiding the next generation of engineers in MERN stack and AI engineering at HACA.
            </p>
            
            <div className="mt-2">
              <LinkPreview
                title="Read my full developer journey →"
                link="/about"
                customImage={{
                  src: "/photo.jpg",
                  alt: "Mubashir Palapadiyan — Biography",
                }}
                previewWidth={280}
                previewHeight={160}
                radius={14}
                placement="top"
                align="left"
                textColor="#534fff"
                underlineColor="rgba(83, 79, 255, 0.4)"
                font={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  fontFamily: "var(--font-sora), sans-serif",
                }}
              />
            </div>

            {/* Social Links Row */}
            <div className="flex flex-wrap gap-4 mt-8 select-none">
              {socialLinks.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#1f1f1f] rounded-xl px-4 py-2.5 bg-[#111111] text-xs font-semibold text-[#888888] tracking-wider transition-all duration-300 hover:border-accent-highlight hover:text-[#ffffff] hover:bg-[#141414]"
                >
                  <span className="text-accent-highlight">✦</span>
                  <span className="text-[#f0f0f0]">{link.name}:</span>
                  <span className="opacity-75">{link.handle}</span>
                </a>
              ))}
            </div>
          </motion.div>

          {/* RIGHT SIDE: Info cards on a turntable carousel (5 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
            className="lg:col-span-5 w-full"
          >
            <div className="relative h-[300px] sm:h-[380px] w-full">
              <TurntableCarousel
                items={infoCards.map((card, idx) => ({
                  label: `${card.label}: ${card.value}`,
                  content: <InfoCard {...card} index={idx} total={infoCards.length} />,
                }))}
                cardWidth={CARD.w}
                cardHeight={CARD.h}
                corner={18}
                depth={110}
                sink={45}
                motion={{ float: 18, spin: 0, settle: 50 }}
              />
            </div>
            <p className="mt-4 text-center text-[9px] font-sans font-semibold uppercase tracking-[0.25em] text-[#555] select-none">
              <span className="text-accent-highlight">✦</span> Swipe or use arrow keys
            </p>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
