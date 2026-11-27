"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import CobaltSprite from "@/components/CobaltSprite";

interface AskAIButtonProps {
  /** Hide until the masthead preloader has finished. */
  visible?: boolean;
}

/**
 * Floating bottom-left CTA that opens the AskMyCV assistant.
 *
 * Sized to mirror the HIRE ME pill on the right (VenomButton: 44px tall,
 * 24px from the bottom/side edge, Sora 12px bold, 0.08em tracking) so the
 * two read as one matched pair across the bottom of the screen.
 */
export default function AskAIButton({ visible = true }: AskAIButtonProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="fixed bottom-6 left-6 z-50"
        >
          <Link
            href="/askmycv"
            aria-label="Ask my AI about my resume"
            title="Ask my AI about my resume"
            className="group flex h-[44px] items-center gap-2.5 rounded-full border border-accent-highlight/35 bg-[#111111]/90 pl-[6px] pr-5 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.7),0_0_18px_rgba(83,79,255,0.22)] transition-all duration-300 hover:border-accent-highlight hover:shadow-[0_8px_30px_rgba(0,0,0,0.7),0_0_28px_rgba(83,79,255,0.45)] select-none"
          >
            {/* Mascot */}
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent-highlight/40 bg-[#161616] transition-colors group-hover:border-accent-highlight">
              <CobaltSprite
                scale={112}
                follow="page"
                background="transparent"
                spriteColor="#3220f8"
                reach={8}
                float={7}
              />
            </span>

            <span className="whitespace-nowrap font-sans text-[12px] font-bold uppercase leading-none tracking-[0.08em] text-white">
              Ask my <span className="text-accent-highlight">AI</span>
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
