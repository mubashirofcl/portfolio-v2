"use client";

import React from "react";
import { motion } from "framer-motion";
import { Boxes, Globe2, Layers3, GraduationCap, type LucideIcon } from "lucide-react";
import SpotlightCard from "./SpotlightCard";

interface StatItem {
  value: string;
  suffix?: string;
  label: string;
  icon: LucideIcon;
}

const stats: StatItem[] = [
  { value: "5", suffix: "+", label: "Full-Stack & AI Systems", icon: Boxes },
  { value: "2", label: "Live Client Platforms", icon: Globe2 },
  { value: "25", suffix: "+", label: "Technologies & Cloud Tools", icon: Layers3 },
  { value: "HACA", label: "MERN & AI Engineering Mentor", icon: GraduationCap },
];

export default function ProfessionalStats() {
  return (
    <section className="bg-transparent py-[120px] px-6 sm:px-12 lg:px-24 border-b border-[#1f1f1f] relative z-20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map(({ value, suffix, label, icon: Icon }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: idx * 0.1, ease: "easeOut" }}
            className="h-full"
          >
            <SpotlightCard className="h-full">
              <div className="flex h-full min-h-[200px] flex-col p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.03] text-[#888888] transition-colors duration-300 group-hover:border-accent-highlight/30 group-hover:text-accent-highlight">
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <span className="font-display text-sm tracking-[0.2em] text-[#3a3a3a] transition-colors group-hover:text-accent-highlight/60">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="mt-auto pt-8">
                  <p className="font-display text-6xl sm:text-7xl leading-none tracking-wider text-[#f0f0f0]">
                    {value}
                    {suffix && <span className="text-accent-highlight">{suffix}</span>}
                  </p>
                  <div className="my-4 h-px w-10 bg-white/10 transition-all duration-500 group-hover:w-16 group-hover:bg-accent-highlight/60" />
                  <p className="text-[13px] font-medium leading-snug tracking-wide text-[#888888] transition-colors group-hover:text-[#e8e8e8]">
                    {label}
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
