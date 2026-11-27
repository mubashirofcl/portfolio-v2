"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Check, ChevronDown, Copy, FileText } from "lucide-react";
import type { CvSource } from "./api";
import CobaltSprite from "@/components/CobaltSprite";

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: CvSource[];
  typed?: boolean;
}

/** Interactive Cobalt Sprite 3D avatar for the AI assistant. */
export function AssistantAvatar({ size = 32, pulse = false }: { size?: number; pulse?: boolean }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size }}
    >
      <span
        className={`absolute -inset-[2px] rounded-full bg-gradient-to-br from-accent-highlight via-[#8b88ff] to-accent-highlight/30 ${
          pulse ? "animate-pulse" : ""
        }`}
      />
      <span className="relative block h-full w-full overflow-hidden rounded-full border border-accent-highlight/40 bg-[#0d0d0d]">
        <CobaltSprite
          scale={115}
          follow="page"
          background="transparent"
          spriteColor="#3220f8"
          float={size > 60 ? 12 : 6}
          reach={size > 60 ? 10 : 7}
        />
      </span>
    </span>
  );
}

function renderBold(text: string, keyPrefix: string) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={`${keyPrefix}-${i}`} className="font-semibold text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

const Caret = () => (
  <span className="inline-block w-[2px] h-[1.05em] ml-0.5 bg-accent-highlight animate-pulse align-[-0.15em]" />
);

function FormattedContent({ content, isTyping }: { content: string; isTyping: boolean }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let list: React.ReactNode[] = [];

  const flushList = (key: string) => {
    if (list.length) {
      elements.push(
        <ul key={key} className="space-y-2.5">
          {list}
        </ul>
      );
      list = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    const isLast = idx === lines.length - 1;

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      list.push(
        <li key={`li-${idx}`} className="relative pl-5">
          <span className="absolute left-0 top-[0.2em] text-[10px] text-accent-highlight">✦</span>
          {renderBold(trimmed.substring(2), `li-${idx}`)}
          {isTyping && isLast && <Caret />}
        </li>
      );
      return;
    }

    flushList(`ul-${idx}`);
    if (trimmed !== "") {
      elements.push(
        <p key={`p-${idx}`}>
          {renderBold(trimmed, `p-${idx}`)}
          {isTyping && isLast && <Caret />}
        </p>
      );
    }
  });
  flushList("ul-end");

  return (
    <div className="space-y-3.5 text-[14.5px] sm:text-[15px] leading-[1.75] text-[#b8b8b8] font-light">
      {elements}
    </div>
  );
}

function Sources({ sources }: { sources: CvSource[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!sources.length) return null;

  const active = open !== null ? sources[open] : null;

  return (
    <div className="mt-5">
      <p className="mb-2 text-[9px] tracking-[0.25em] uppercase font-bold text-[#555]">
        Sources · {sources.length}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((s, i) => {
          const title =
            s.project && s.type === "project" ? s.project : s.section || s.project || "CV chunk";
          const isOpen = open === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isOpen
                  ? "border-accent-highlight/60 bg-accent-highlight/10 text-white"
                  : "border-[#222] bg-[#111111] text-[#8a8a8a] hover:border-[#333] hover:text-[#e8e8e8]"
              }`}
            >
              <FileText size={11} className={isOpen ? "text-accent-highlight" : ""} />
              <span className="max-w-[160px] truncate">{title}</span>
              {typeof s.score === "number" && (
                <span className="text-accent-highlight/90 font-semibold">{Math.round(s.score * 100)}%</span>
              )}
              <ChevronDown size={11} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>
          );
        })}
      </div>

      {active && (
        <div
          data-lenis-prevent
          className="askmycv-scroll askmycv-fade-in mt-2.5 max-h-56 overflow-y-auto rounded-xl border border-[#1f1f1f] bg-[#0d0d0d] p-3.5 text-[12px] leading-relaxed text-[#8f8f8f] font-mono whitespace-pre-wrap"
        >
          {active.content || "No snippet available for this chunk."}
        </div>
      )}
    </div>
  );
}

interface MessageProps {
  message: ChatMessage;
  onTyping?: () => void;
  onTyped?: (id: number) => void;
}

export default function Message({ message, onTyping, onTyped }: MessageProps) {
  const isUser = message.role === "user";
  const full = message.content || "";
  const [shown, setShown] = useState(() => (isUser || message.typed ? full.length : 0));
  const [copied, setCopied] = useState(false);

  // Typewriter reveal for assistant answers.
  useEffect(() => {
    if (isUser || shown >= full.length) return;
    const step = Math.max(1, Math.ceil(full.length / 180));
    const timer = setTimeout(() => {
      const next = Math.min(shown + step, full.length);
      setShown(next);
      onTyping?.();
      if (next === full.length) onTyped?.(message.id);
    }, 25);
    return () => clearTimeout(timer);
  }, [shown, full, isUser, message.id, onTyping, onTyped]);

  const isTyping = !isUser && shown < full.length;

  if (isUser) {
    return (
      <div className="flex justify-end askmycv-fade-in">
        <div className="max-w-[85%] sm:max-w-[70%] rounded-[20px] rounded-br-md bg-gradient-to-br from-[#5b57ff] to-[#3f3bd9] px-4 py-2.5 sm:px-5 sm:py-3">
          <p className="whitespace-pre-wrap break-words text-[14.5px] sm:text-[15px] leading-relaxed text-white">
            {full}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex gap-3 sm:gap-4 askmycv-fade-in">
      <AssistantAvatar size={32} />
      <div className="min-w-0 flex-1 pt-1">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#f0f0f0]">Mubashir&apos;s AI</span>
          <span className="rounded-full bg-accent-highlight/15 px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.15em] text-accent-highlight">
            RAG
          </span>
        </div>

        <FormattedContent content={full.substring(0, shown)} isTyping={isTyping} />

        {!isTyping && (
          <>
            {message.sources && <Sources sources={message.sources} />}
            <button
              onClick={() => {
                navigator.clipboard.writeText(full);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] text-[#555] opacity-100 sm:opacity-0 group-hover:opacity-100 hover:text-white hover:bg-[#141414] transition-all"
              title="Copy answer"
            >
              {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
