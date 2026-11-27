"use client";

import React from "react";
import { motion } from "framer-motion";
import { Building2, CalendarDays } from "lucide-react";
import SpotlightCard from "./SpotlightCard";

interface ExperienceItem {
  role: string;
  company: string;
  type: string;
  duration: string;
  current?: boolean;
  details: string[];
  tags: string[];
}

const experiences: ExperienceItem[] = [
  {
    role: "MERN Stack Developer & AI Engineering Mentor",
    company: "HACA, Calicut",
    type: "Full-Time",
    duration: "Oct 2026 – Present",
    current: true,
    details: [
      "Work in a combined developer and mentor role, spearheading production-grade development alongside engineering mentorship.",
      "Mentor learners across comprehensive frontend (React, Next.js) and backend (Node.js, Express, MongoDB, PostgreSQL) MERN stack curricula.",
      "Train engineers in AI engineering concepts, RAG pipeline construction, prompt engineering, and LLM integrations.",
    ],
    tags: ["MERN", "Next.js", "PostgreSQL", "RAG", "Mentoring"],
  },
  {
    role: "Freelance Web Developer & Founder",
    company: "Orvyn Labs",
    type: "Self-Founded",
    duration: "Jan 2024 – Present",
    current: true,
    details: [
      "Run an independent freelance development practice delivering complete digital web solutions from requirements and UI/UX design to cloud infrastructure.",
      "Delivered and maintain live client production platforms: Azura Resorts (azuraresorts.in) and BIG4 Tiles & Sanitary (big4.co.in).",
      "Reviewed AI-agent-generated code on BIG4, catching security leaks, database integrity flaws, and deployment risks prior to production release.",
    ],
    tags: ["Next.js", "UI/UX", "Vercel", "Client Delivery"],
  },
  {
    role: "MERN Stack Developer Trainee",
    company: "Brototype, Calicut",
    type: "Training",
    duration: "Jan 2024 – Oct 2026",
    details: [
      "Completed rigorous, production-focused training in full-stack architecture, REST API design, middleware architecture, and JWT authentication.",
      "Architected and shipped end-to-end applications adhering to the Service/Repository pattern and normalized MongoDB schema design with aggregation pipelines.",
      "Gained hands-on production experience in Docker containerization, AWS EC2/S3 cloud deployments, Nginx reverse proxy, and CI/CD pipelines.",
    ],
    tags: ["REST APIs", "JWT", "MongoDB", "Docker", "AWS"],
  },
];

export default function JourneyTimeline() {
  return (
    <section id="experience" className="bg-transparent py-[120px] px-6 sm:px-12 lg:px-24 border-b border-[#1f1f1f] relative z-20">
      <div className="max-w-4xl mx-auto">
        {/* Section Header */}
        <div className="mb-16 sm:mb-20 text-left">
          <span className="text-[10px] tracking-[0.25em] text-accent-highlight uppercase font-bold font-sans block mb-3">
            04 / CHRONOLOGY
          </span>
          <h2 className="text-4xl sm:text-5xl font-display text-[#f0f0f0] tracking-wider leading-none uppercase mb-4 select-none">
            Experience
          </h2>
          <p className="text-sm sm:text-base text-[#888888] font-sans font-normal max-w-xl">
            My professional journey.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative pl-8 sm:pl-12">
          {/* Rail: fades out at the bottom */}
          <div className="absolute left-[7px] sm:left-[11px] top-2 bottom-0 w-px bg-gradient-to-b from-accent-highlight/60 via-white/10 to-transparent" />

          <div className="flex flex-col gap-10 sm:gap-12">
            {experiences.map((exp, idx) => (
              <motion.div
                key={exp.role}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, delay: idx * 0.12, ease: "easeOut" }}
                className="relative"
              >
                {/* Dot */}
                <span
                  className={`absolute -left-8 sm:-left-12 top-8 flex h-[15px] w-[15px] sm:h-[23px] sm:w-[23px] items-center justify-center rounded-full border bg-[#0a0a0a] ${
                    exp.current ? "border-accent-highlight/60" : "border-white/15"
                  }`}
                >
                  {exp.current && (
                    <span className="absolute inset-0 rounded-full bg-accent-highlight/30 animate-ping" />
                  )}
                  <span
                    className={`relative h-[5px] w-[5px] sm:h-[7px] sm:w-[7px] rounded-full ${
                      exp.current ? "bg-accent-highlight shadow-[0_0_10px_rgba(83,79,255,0.9)]" : "bg-[#666]"
                    }`}
                  />
                </span>

                <SpotlightCard active={exp.current && idx === 0}>
                  <div className="p-6 sm:p-8">
                    {/* Header */}
                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="min-w-0">
                        <h3 className="text-lg sm:text-xl font-sans font-bold leading-snug tracking-wide text-[#f0f0f0]">
                          {exp.role}
                        </h3>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] font-medium text-[#888888]">
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 size={13} className="text-accent-highlight/80" />
                            {exp.company}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-[#444]" />
                          <span>{exp.type}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {exp.current && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            Current
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#b4b4b4]">
                          <CalendarDays size={12} className="text-[#777]" />
                          {exp.duration}
                        </span>
                      </div>
                    </div>

                    <div className="my-6 h-px bg-gradient-to-r from-white/[0.08] via-white/[0.04] to-transparent" />

                    {/* Details */}
                    <ul className="flex flex-col gap-3.5">
                      {exp.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-3 text-[13px] sm:text-sm leading-relaxed text-[#9a9a9a]">
                          <span className="mt-[0.45em] text-[9px] text-accent-highlight select-none">✦</span>
                          <span className="transition-colors group-hover:text-[#cfcfcf]">{detail}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Tags */}
                    <div className="mt-6 flex flex-wrap gap-1.5">
                      {exp.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#8a8a8a] transition-colors group-hover:border-accent-highlight/25 group-hover:text-[#cfcfcf]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
