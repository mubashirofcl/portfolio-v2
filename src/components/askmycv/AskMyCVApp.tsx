"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  Code2,
  Database,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Info,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import Message, { AssistantAvatar, type ChatMessage } from "./Message";
import { askQuestion, fetchProfile, type Profile } from "./api";
import CobaltSprite from "@/components/CobaltSprite";
import VortexDustFall from "@/components/VortexDustFall";

type Status = "checking" | "online" | "offline";

// Shown until (or if) the backend profile loads.
const FALLBACK_PROFILE: Profile = {
  name: "Mubashir PP",
  role: "Full-Stack Developer",
  experience: "",
  location: "Wayanad, Kerala",
  education: "",
  email: "",
  githubUrl: "https://github.com/mubashirofcl",
  linkedinUrl: "https://linkedin.com/in/mubashirpp",
  initials: "MP",
};

const PROMPT_CARDS = [
  { label: "Skills", question: "What are your main technical skills?", icon: Code2 },
  { label: "Projects", question: "Tell me about your projects.", icon: Briefcase },
  { label: "Tech Stack", question: "What technologies have you worked with?", icon: Database },
  { label: "Experience", question: "What is your experience?", icon: GraduationCap },
];

const FOLLOW_UPS = [
  ...PROMPT_CARDS,
  { label: "NEXTZEN", question: "Tell me about the NEXTZEN project." },
];

const HERO_TAGS = ["RAG Pipeline", "Vector Search", "Groq LLM", "Source Citations"];

const PIPELINE = [
  { title: "PDF Extraction", text: "Raw text is parsed from the resume PDF." },
  { title: "Section-Aware Chunking", text: "The CV is split into topic and project chunks." },
  { title: "Local Embeddings", text: "Each chunk becomes a 384-dim vector (all-MiniLM-L6-v2)." },
  { title: "Vector Search", text: "Your question is matched by cosine similarity in MongoDB Atlas." },
  { title: "Grounded Generation", text: "Groq's LLM answers only from the retrieved chunks, with sources." },
];

const RESUME_URL = "/resume.pdf";

export default function AskMyCVApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [profile, setProfile] = useState<Profile>(FALLBACK_PROFILE);
  const [status, setStatus] = useState<Status>("checking");

  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const firstName = profile.name.split(" ")[0];
  const hasChat = messages.length > 0;

  useEffect(() => {
    fetchProfile()
      .then((data) => {
        if (data?.name) setProfile((prev) => ({ ...prev, ...data }));
        setStatus("online");
      })
      .catch(() => setStatus("offline"));
  }, []);

  const scrollToBottom = useCallback(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, loading, scrollToBottom]);

  // Auto-grow the textarea up to ~5 lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [question]);

  const markTyped = useCallback((id: number) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, typed: true } : m)));
  }, []);

  const send = async (value: string) => {
    const q = value.trim();
    if (!q || loading) return;

    setQuestion("");
    setMessages((prev) => [...prev, { id: nextId.current++, role: "user", content: q }]);
    setLoading(true);

    try {
      const res = await askQuestion(q);
      setMessages((prev) => [
        ...prev,
        { id: nextId.current++, role: "assistant", content: res.answer, sources: res.sources || [] },
      ]);
      setStatus("online");
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          content: "I couldn't reach the AskMyCV engine right now. Please try again in a moment.",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const newChat = () => {
    setMessages([]);
    setQuestion("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* ── Background: dot grid + indigo glow ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, black 20%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, black 20%, transparent 75%)",
          }}
        />
        <div className="absolute -top-48 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-accent-highlight/[0.10] blur-[150px]" />
      </div>

      {/* ── Header ── */}
      <header className="relative z-30 shrink-0 border-b border-white/[0.06] bg-[#0a0a0a]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link
              href="/"
              aria-label="Back to portfolio"
              className="group flex h-9 items-center gap-2 rounded-full border border-[#1f1f1f] bg-[#111111]/80 pl-2.5 pr-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#888888] hover:border-[#333] hover:text-white transition-colors"
            >
              <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">Portfolio</span>
            </Link>
            <span className="font-display text-[26px] leading-none tracking-wider text-[#f0f0f0] pt-[3px]">
              ASKMY<span className="text-accent-highlight">CV</span>
            </span>
            <StatusPill status={status} />
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {hasChat && (
              <IconButton label="New chat" onClick={newChat}>
                <RotateCcw size={15} />
              </IconButton>
            )}
            <IconButton label="How it works" onClick={() => setAboutOpen(true)}>
              <Info size={15} />
            </IconButton>
            <button
              onClick={() => setResumeOpen(true)}
              className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[10px] font-bold uppercase tracking-[0.15em] text-black hover:bg-accent-highlight hover:text-white transition-colors"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">Resume</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Conversation ── */}
      <main data-lenis-prevent className="askmycv-scroll relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 sm:px-6">
          {!hasChat ? (
            <Hero firstName={firstName} role={profile.role} onAsk={send} />
          ) : (
            <div className="space-y-9 py-10">
              {messages.map((m) => (
                <Message key={m.id} message={m} onTyping={scrollToBottom} onTyped={markTyped} />
              ))}

              {loading && (
                <div className="flex items-center gap-4 askmycv-fade-in">
                  <AssistantAvatar size={32} pulse />
                  <div className="flex items-center gap-2 text-[13px] text-[#777]">
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-accent-highlight animate-bounce"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </span>
                    Searching the CV…
                  </div>
                </div>
              )}
              <div ref={endRef} className="h-2" />
            </div>
          )}
        </div>
      </main>

      {/* ── Composer ── */}
      <div className="relative z-20 shrink-0 px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
        <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
        <div className="mx-auto w-full max-w-3xl">
          {hasChat && (
            <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
              {FOLLOW_UPS.map(({ label, question: q }) => (
                <button
                  key={label}
                  onClick={() => send(q)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-[#1f1f1f] bg-[#111111]/80 px-3 py-1.5 text-[10px] font-semibold tracking-wider text-[#aaa] hover:border-accent-highlight/50 hover:text-white transition-colors disabled:opacity-40"
                >
                  <span className="text-accent-highlight">✦</span> {label}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(question);
            }}
            className="group relative rounded-2xl bg-gradient-to-br from-[#262626] to-[#1a1a1a] p-px focus-within:from-accent-highlight focus-within:to-[#8b88ff]/40 transition-colors shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-end gap-2 rounded-[15px] bg-[#111111] p-2 pl-4">
              <textarea
                ref={inputRef}
                rows={1}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(question);
                  }
                }}
                placeholder={`Ask anything about ${firstName}'s experience…`}
                className="askmycv-scroll max-h-[140px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-[#f0f0f0] outline-none placeholder:text-[#555]"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-highlight text-white shadow-[0_0_20px_rgba(83,79,255,0.45)] hover:bg-accent-hover transition-all disabled:bg-[#1f1f1f] disabled:text-[#555] disabled:shadow-none disabled:cursor-not-allowed"
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </button>
            </div>
          </form>

          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-[#4a4a4a]">
            <ShieldCheck size={11} className="text-accent-highlight/70" />
            Answers are grounded in my CV — if it isn&apos;t there, I won&apos;t make it up.
          </p>
        </div>
      </div>

      {aboutOpen && <HowItWorks onClose={() => setAboutOpen(false)} />}
      {resumeOpen && <ResumeModal name={profile.name} onClose={() => setResumeOpen(false)} />}
    </div>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

function Hero({ firstName, role, onAsk }: { firstName: string; role: string; onAsk: (q: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-10 text-center askmycv-fade-in">
      {/* Interactive 3D Cobalt Sprite Mascot */}
      <div className="relative mt-8 mb-3 flex items-center justify-center">
        <div className="absolute h-40 w-40 sm:h-48 sm:w-48 rounded-full bg-accent-highlight/20 blur-3xl animate-pulse" />

        {/* Vortex halo: the glowing ring sits just above the robot's head and the
            dust column falls behind it. Ring diameter ≈ 0.55 × canvas height, ring
            centre ≈ 0.24 × height above the canvas centre — sized so the ring is a
            little wider than the robot and clears its head by ~12px. */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[390px] sm:h-[360px] sm:w-[470px]"
          style={{ transform: "translate(-50%, calc(-50% - 20px))" }}
        >
          <VortexDustFall
            background="transparent"
            baseColor="rgba(157, 154, 255, 0.65)"
            accentColor="#8b88ff"
            speed={40}
            ring={{ radius: 142, thickness: 6 }}
            style={{ minWidth: 0, minHeight: 0 }}
          />
        </div>

        <div className="relative h-40 w-40 sm:h-48 sm:w-48 cursor-pointer transition-transform duration-300 hover:scale-[1.04]">
          <CobaltSprite
            scale={95}
            follow="page"
            reach={10}
            lean={9}
            blink={9}
            float={12}
            spriteColor="#3220f8"
            background="transparent"
          />
        </div>
      </div>

      <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-accent-highlight">
        AI Resume Assistant
      </span>

      <h1 className="mt-3 font-display text-[56px] leading-[0.9] tracking-wider text-[#f0f0f0] sm:text-[88px]">
        ASK ME <span className="bg-gradient-to-r from-accent-highlight to-[#9d9aff] bg-clip-text text-transparent">ANYTHING</span>
      </h1>

      <p className="mt-4 max-w-md text-sm leading-relaxed text-[#888888] sm:text-[15px]">
        Chat with {firstName}&apos;s CV. I&apos;m an AI trained on {firstName}&apos;s resume
        {role ? ` (${role})` : ""} — ask about skills, projects or experience.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {HERO_TAGS.map((t) => (
          <span
            key={t}
            className="rounded-full border border-[#1f1f1f] bg-[#111111]/80 px-3 py-1.5 text-[9px] font-semibold tracking-wider text-[#aaa] sm:text-[10px]"
          >
            <span className="text-accent-highlight">✦</span> {t}
          </span>
        ))}
      </div>

      <div className="mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {PROMPT_CARDS.map(({ label, question, icon: Icon }) => (
          <button
            key={label}
            onClick={() => onAsk(question)}
            className="group relative flex items-center gap-4 rounded-2xl border border-[#1f1f1f] bg-[#111111]/80 p-4 text-left backdrop-blur-sm transition-all duration-300 hover:border-accent-highlight hover:bg-[#141414] hover:shadow-[0_8px_30px_rgba(0,0,0,0.8)]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1f1f1f] bg-[#141414] text-[#f0f0f0] transition-colors group-hover:border-accent-highlight/30 group-hover:text-accent-highlight">
              <Icon size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#555] group-hover:text-accent-highlight transition-colors">
                {label}
              </span>
              <span className="mt-0.5 block text-[13.5px] font-medium text-[#e8e8e8]">{question}</span>
            </span>
            <ArrowUpRight
              size={16}
              className="shrink-0 text-[#444] transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1f1f1f] bg-[#111111]/80 text-[#888888] hover:border-[#333] hover:text-white transition-colors"
    >
      {children}
    </button>
  );
}

function StatusPill({ status }: { status: Status }) {
  const map: Record<Status, { dot: string; label: string }> = {
    checking: { dot: "bg-[#666]", label: "Connecting" },
    online: { dot: "bg-emerald-400", label: "Online" },
    offline: { dot: "bg-amber-400", label: "Offline" },
  };
  const s = map[status];
  return (
    <span className="hidden md:inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#666]">
      <span className="relative flex h-1.5 w-1.5">
        {status === "online" && <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60" />}
        <span className={`relative h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {s.label}
    </span>
  );
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

function HowItWorks({ onClose }: { onClose: () => void }) {
  useEscape(onClose);
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/60 backdrop-blur-sm askmycv-fade-in" onClick={onClose}>
      <aside
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="askmycv-scroll askmycv-slide-in h-full w-full max-w-md overflow-y-auto border-l border-[#1f1f1f] bg-[#0d0d0d] p-6 sm:p-8"
      >
        <div className="flex items-start justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-accent-highlight">Under The Hood</span>
          <IconButton label="Close" onClick={onClose}>
            <X size={15} />
          </IconButton>
        </div>
        <h2 className="mt-2 font-display text-5xl leading-none tracking-wider text-[#f0f0f0]">How It Works</h2>
        <p className="mt-4 text-sm leading-relaxed text-[#888888]">
          AskMyCV is a Retrieval-Augmented Generation pipeline. Instead of letting an LLM guess, it fetches the most
          relevant parts of the real resume at question time and answers only from them.
        </p>

        <ol className="relative mt-8 space-y-6 border-l border-[#1f1f1f] pl-6">
          {PIPELINE.map((step, i) => (
            <li key={step.title} className="relative">
              <span className="absolute -left-[33px] top-0 flex h-4 w-4 items-center justify-center rounded-full border border-accent-highlight/50 bg-[#0d0d0d]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-highlight" />
              </span>
              <span className="font-display text-lg leading-none tracking-wider text-accent-highlight">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="mt-1 text-sm font-semibold text-[#f0f0f0]">{step.title}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-[#888888]">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-2xl border border-[#1f1f1f] bg-[#111111] p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#555]">Built with</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {["Node.js", "Express", "MongoDB Atlas", "Transformers.js", "Groq", "Next.js"].map((t) => (
              <span key={t} className="rounded-full border border-[#1f1f1f] bg-[#0d0d0d] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#aaa]">
                <span className="text-accent-highlight">✦</span> {t}
              </span>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function ResumeModal({ name, onClose }: { name: string; onClose: () => void }) {
  useEscape(onClose);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-2 backdrop-blur-md sm:p-6 askmycv-fade-in"
      onClick={onClose}
    >
      <div
        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#1f1f1f] bg-[#111111] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1f1f1f] px-5 py-3.5">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-accent-highlight">Curriculum Vitae</span>
            <h2 className="truncate font-display text-2xl leading-none tracking-wider text-[#f0f0f0]">{name}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-[#2a2a2a] bg-[#1c1c1c] px-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#e8e8e8] hover:border-[#444] sm:inline-flex"
            >
              <ExternalLink size={12} /> Open
            </a>
            <a
              href={RESUME_URL}
              download
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[10px] font-bold uppercase tracking-[0.15em] text-black hover:bg-accent-highlight hover:text-white transition-colors"
            >
              <Download size={12} /> Download
            </a>
            <IconButton label="Close" onClick={onClose}>
              <X size={15} />
            </IconButton>
          </div>
        </div>
        <object data={`${RESUME_URL}#toolbar=0&navpanes=0`} type="application/pdf" className="h-full w-full bg-[#0a0a0a]">
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-sm text-[#888888]">Your browser can&apos;t preview PDFs inline.</p>
            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-5 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-black"
            >
              Open PDF
            </a>
          </div>
        </object>
      </div>
    </div>
  );
}
