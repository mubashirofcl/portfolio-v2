"use client";

import React from "react";
import { motion } from "framer-motion";
import { Layers, Globe, ShoppingCart, Cpu, Cloud, Gauge, ArrowUpRight, type LucideIcon } from "lucide-react";
import SpotlightCard from "./SpotlightCard";

interface ServiceItem {
  title: string;
  description: string;
  icon: LucideIcon;
  tags: string[];
}

const services: ServiceItem[] = [
  {
    title: "Full-Stack MERN & Next.js",
    description:
      "Architecting high-performance web applications using React.js and Next.js frontends, TanStack Query, Redux Toolkit, and robust Node.js server architectures.",
    icon: Layers,
    tags: ["React", "Next.js", "Node.js"],
  },
  {
    title: "AI Engineering & RAG Pipelines",
    description:
      "Designing intelligent RAG pipelines with Google Gemini API, Groq (Llama 3.3), MongoDB Atlas Vector Search, and automated ground-truth evaluation labs.",
    icon: Cpu,
    tags: ["RAG", "Gemini", "Groq"],
  },
  {
    title: "Microservices & Distributed Systems",
    description:
      "Building resilient microservices with API gateways, RabbitMQ, event-driven messaging, service discovery, Saga patterns, and circuit breaker fault tolerance.",
    icon: Globe,
    tags: ["RabbitMQ", "API Gateway", "Saga"],
  },
  {
    title: "E-Commerce & Monorepo Systems",
    description:
      "Full-featured e-commerce platforms with Razorpay payments, COD, wallet engines, Turborepo monorepos, WebSockets, and role-based admin dashboards.",
    icon: ShoppingCart,
    tags: ["Razorpay", "Turborepo", "WebSockets"],
  },
  {
    title: "Cloud DevOps & CI/CD Pipelines",
    description:
      "Containerized deployments via Docker on AWS EC2, S3 media hosting, CloudFront CDN, Nginx reverse proxies, and automated GitHub Actions CI/CD pipelines.",
    icon: Cloud,
    tags: ["Docker", "AWS", "GitHub Actions"],
  },
  {
    title: "Database Architecture & Optimization",
    description:
      "Designing normalized schemas in MongoDB and PostgreSQL with Prisma ORM, aggregation pipelines, query indexing, and fixing live production bottlenecks.",
    icon: Gauge,
    tags: ["MongoDB", "PostgreSQL", "Prisma"],
  },
];

export default function ServicesGrid() {
  return (
    <section id="services" className="bg-transparent py-[120px] px-6 sm:px-12 lg:px-24 border-b border-[#1f1f1f] relative z-20">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-16 sm:mb-20 text-left">
          <span className="text-[10px] tracking-[0.25em] text-accent-highlight uppercase font-bold font-sans block mb-3">
            02 / CAPABILITIES
          </span>
          <h2 className="text-4xl sm:text-5xl font-display text-[#f0f0f0] tracking-wider leading-none uppercase mb-4 select-none">
            What I Do
          </h2>
          <p className="text-sm sm:text-base text-[#888888] font-sans font-normal max-w-xl">
            End-to-end development — from architecture to deployment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {services.map(({ title, description, icon: Icon, tags }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: (idx % 3) * 0.1, ease: "easeOut" }}
              className="h-full"
            >
              <SpotlightCard className="h-full">
                <div className="flex h-full min-h-[300px] flex-col p-7 sm:p-8">
                  {/* Icon + index */}
                  <div className="flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent-highlight/20 bg-accent-highlight/[0.08] text-accent-highlight transition-all duration-300 group-hover:border-accent-highlight/50 group-hover:bg-accent-highlight group-hover:text-white group-hover:shadow-[0_0_24px_rgba(83,79,255,0.45)]">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <span className="flex items-center gap-1 font-display text-sm tracking-[0.2em] text-[#3a3a3a] transition-colors group-hover:text-accent-highlight/70">
                      {String(idx + 1).padStart(2, "0")}
                      <ArrowUpRight
                        size={14}
                        className="-translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                      />
                    </span>
                  </div>

                  {/* Copy */}
                  <h3 className="mt-7 text-lg font-sans font-bold leading-snug tracking-wide text-[#f0f0f0]">
                    {title}
                  </h3>
                  <p className="mt-3 text-[13px] sm:text-sm font-sans leading-relaxed text-[#888888] transition-colors group-hover:text-[#b4b4b4]">
                    {description}
                  </p>

                  {/* Tags pinned to the bottom so every card lines up */}
                  <div className="mt-auto pt-6">
                  <div className="flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#8a8a8a] transition-colors group-hover:border-accent-highlight/25 group-hover:text-[#cfcfcf]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
