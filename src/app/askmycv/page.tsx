import type { Metadata } from "next";
import AskMyCVApp from "@/components/askmycv/AskMyCVApp";

export const metadata: Metadata = {
  title: "AskMyCV — Chat with My Resume (AI / RAG)",
  description:
    "Ask an AI assistant anything about Mubashir PP's skills, projects and experience. Answers are grounded in the actual CV using a RAG pipeline with vector search and source citations.",
  alternates: {
    canonical: "https://mubashiir.in/askmycv",
  },
  openGraph: {
    title: "AskMyCV — Chat with Mubashir PP's Resume",
    description:
      "A RAG-powered AI assistant that answers questions about my CV with grounded, source-cited responses.",
    url: "https://mubashiir.in/askmycv",
    images: [{ url: "/askmycv_mockup.webp" }],
  },
};

export default function AskMyCVPage() {
  return <AskMyCVApp />;
}
