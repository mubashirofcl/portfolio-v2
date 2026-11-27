// Client for the AskMyCV RAG backend.
// Requests go to /api/askmycv/*, which next.config.mjs rewrites to ASKMYCV_API_URL.

const BASE = "/api/askmycv";

export interface CvSource {
  type?: string;
  section?: string;
  project?: string;
  content?: string;
  score?: number;
}

export interface ChatResponse {
  answer: string;
  sources?: CvSource[];
}

export interface Profile {
  name: string;
  role: string;
  experience: string;
  location: string;
  education: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  initials: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) {
    throw new Error(`AskMyCV API ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const askQuestion = (question: string) =>
  request<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ question }),
  });

export const fetchProfile = () => request<Partial<Profile>>("/profile");
