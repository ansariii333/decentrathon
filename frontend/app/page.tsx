"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

type Profile = {
  id: string;
  full_name: string;
  university: string;
  region: string;
  skills: string[];
  interests: string[];
  goals: string[];
  preferred_countries: string[];
  preferred_types: string[];
  gpa: number | null;
};

type Opportunity = {
  id: string;
  title: string;
  organizer: string;
  type: string;
  deadline: string;
  country: string;
  region_scope: string;
  level: string;
  description: string;
  requirements: string[];
  skills: string[];
  tags: string[];
  verification_status: "verified" | "community_verified" | "ai_extracted";
  confidence: number;
  source_label: string;
  source_url: string | null;
  screenshot_name: string | null;
  created_at: string;
  ai_summary: string;
};

type Recommendation = {
  opportunity: Opportunity;
  score: number;
  fit_label: "high" | "good" | "stretch";
  explanation_points: string[];
};

type CommunityGroup = {
  id: string;
  name: string;
  focus: string;
  members: number;
};

type TimelineEvent = {
  id: string;
  student_id: string;
  opportunity_id: string;
  status: "saved" | "applied" | "accepted" | "rejected" | "verified";
  created_at: string;
  note: string;
};

type Explanation = {
  summary: string;
  bullets: string[];
  engine_notes: string[];
  score: number;
  fit_label: string;
};

type Bootstrap = {
  profile: Profile;
  recommendations: Recommendation[];
  groups: CommunityGroup[];
  timeline: TimelineEvent[];
  stats: Record<string, number>;
  architecture: { layer: string; description: string }[];
  storage_mode: string;
  ai_mode: string;
};

type DemoState = {
  profile: Profile;
  opportunities: Opportunity[];
  groups: CommunityGroup[];
  timeline: TimelineEvent[];
};

type AssistantPayload = {
  answer: string;
  suggested_actions: string[];
  mode: string;
};

type ThemeMode = "dark" | "light";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  level: "info" | "success" | "warning";
};

type CommunityPost = {
  id: string;
  groupId: string;
  author: string;
  content: string;
  tags: string[];
  createdAt: string;
  likes: number;
};

type CommunityComment = {
  id: string;
  postId: string;
  author: string;
  body: string;
  createdAt: string;
};

type TeamRequest = {
  id: string;
  groupId: string;
  title: string;
  author: string;
  description: string;
  neededRoles: string[];
  status: "open" | "closed";
  interestedCount: number;
};

type UniversityNode = {
  id: string;
  name: string;
  shortName: string;
  city: string;
  region: string;
  x: number;
  y: number;
  strength: number;
  tier: "strong" | "mid" | "weak";
  focus: string[];
};

type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
const STORAGE_KEY = "gold-student-club-demo-state";
const THEME_KEY = "gold-student-club-theme";
const SAVED_KEY = "gold-student-club-saved-opportunities";
const HIDDEN_KEY = "gold-student-club-hidden-opportunities";
const JOINED_GROUPS_KEY = "gold-student-club-joined-groups";
const NOTIFICATIONS_KEY = "gold-student-club-notifications";
const NOTES_KEY = "gold-student-club-opportunity-notes";
const PROFILE_DRAFT_KEY = "gold-student-club-profile-draft";
const COMMUNITY_POSTS_KEY = "gold-student-club-community-posts";
const COMMUNITY_COMMENTS_KEY = "gold-student-club-community-comments";
const TEAM_REQUESTS_KEY = "gold-student-club-team-requests";
const ASSISTANT_HISTORY_KEY = "gold-student-club-assistant-history";

const defaultProfile: Profile = {
  id: "student-demo",
  full_name: "Aruzhan Sarsen",
  university: "Satbayev University",
  region: "Atyrau",
  skills: ["python", "typescript", "research", "public speaking"],
  interests: ["ai", "hackathons", "scholarships", "research"],
  goals: ["global fellowship", "it career", "research lab"],
  preferred_countries: ["Kazakhstan", "United Kingdom", "United States"],
  preferred_types: ["hackathon", "research", "grant"],
  gpa: 3.72,
};

const defaultOpportunities: Opportunity[] = [
  {
    id: "opp-nu-research",
    title: "Nazarbayev University Research Sprint",
    organizer: "Nazarbayev University",
    type: "research",
    deadline: "2026-04-28",
    country: "Kazakhstan",
    region_scope: "National",
    level: "Advanced",
    description:
      "Intensive research internship for students interested in AI, data analysis, and public impact projects.",
    requirements: ["Strong motivation letter", "Research or project experience", "English reading proficiency"],
    skills: ["python", "research", "data analysis", "machine learning"],
    tags: ["ai", "research", "university", "kazakhstan"],
    verification_status: "verified",
    confidence: 0.96,
    source_label: "University verified call",
    source_url: null,
    screenshot_name: "nu-research-board.png",
    created_at: "2026-04-01T09:00:00",
    ai_summary: "Strong fit for students targeting research paths in Kazakhstan.",
  },
  {
    id: "opp-astana-hack",
    title: "Astana Civic Tech Hackathon",
    organizer: "Astana Hub",
    type: "hackathon",
    deadline: "2026-04-18",
    country: "Kazakhstan",
    region_scope: "Central Asia",
    level: "Intermediate",
    description:
      "48-hour hackathon focused on civic data products, student startups, and smart city prototypes.",
    requirements: ["Team of 2-5", "Prototype idea", "Interest in product building"],
    skills: ["typescript", "product design", "pitching", "frontend"],
    tags: ["hackathon", "startup", "smart city", "community"],
    verification_status: "community_verified",
    confidence: 0.89,
    source_label: "Community confirmed",
    source_url: null,
    screenshot_name: "astana-hackathon-story.png",
    created_at: "2026-04-03T13:40:00",
    ai_summary: "High-energy product sprint with good visibility for student founders.",
  },
  {
    id: "opp-global-fellowship",
    title: "Global Emerging Leaders Fellowship",
    organizer: "Future Leaders Foundation",
    type: "grant",
    deadline: "2026-05-12",
    country: "United Kingdom",
    region_scope: "International",
    level: "Advanced",
    description:
      "Funding and mentorship program for students building social impact, climate, or education initiatives.",
    requirements: ["Demonstrated leadership", "Project portfolio", "Interview round"],
    skills: ["leadership", "research", "public speaking", "project management"],
    tags: ["grant", "leadership", "international", "impact"],
    verification_status: "ai_extracted",
    confidence: 0.78,
    source_label: "AI extracted",
    source_url: null,
    screenshot_name: "global-fellowship-card.png",
    created_at: "2026-04-04T10:15:00",
    ai_summary: "Stretch opportunity with high upside for globally minded student leaders.",
  },
];

const defaultGroups: CommunityGroup[] = [
  {
    id: "community-ai",
    name: "AI & Research Circle",
    focus: "LLM projects, papers, labs, and portfolio building",
    members: 128,
  },
  {
    id: "community-hackathons",
    name: "Hackathon Team Finder",
    focus: "Find teammates for design, code, pitch, and product strategy",
    members: 204,
  },
  {
    id: "community-abroad",
    name: "Study Abroad Hunters",
    focus: "Scholarships, fellowships, essays, and interviews",
    members: 87,
  },
];

const defaultCommunityPosts: CommunityPost[] = [
  {
    id: "post-ai-1",
    groupId: "community-ai",
    author: "Aruzhan",
    content:
      "Looking for students interested in local LLM evaluation and OCR pipelines for opportunity extraction. We need one researcher and one backend engineer.",
    tags: ["ai", "research", "ocr"],
    createdAt: "2026-04-05T09:10:00",
    likes: 12,
  },
  {
    id: "post-hack-1",
    groupId: "community-hackathons",
    author: "Dias",
    content:
      "Astana Civic Tech Hackathon is close. We already have frontend and design, and we need a strong pitch lead for final demo day.",
    tags: ["hackathon", "pitching", "team"],
    createdAt: "2026-04-05T10:30:00",
    likes: 18,
  },
  {
    id: "post-abroad-1",
    groupId: "community-abroad",
    author: "Aigerim",
    content:
      "Sharing a shortlist of research fellowships that are still open for Kazakhstan students with IELTS and research writing experience.",
    tags: ["fellowship", "research", "ielts"],
    createdAt: "2026-04-05T12:05:00",
    likes: 21,
  },
];

const defaultCommunityComments: CommunityComment[] = [
  {
    id: "comment-1",
    postId: "post-ai-1",
    author: "Madi",
    body: "I can help with evaluation metrics and prompt analysis.",
    createdAt: "2026-04-05T09:42:00",
  },
  {
    id: "comment-2",
    postId: "post-hack-1",
    author: "Dana",
    body: "I have demo day pitching experience from two hackathons. DM me.",
    createdAt: "2026-04-05T11:00:00",
  },
];

const defaultTeamRequests: TeamRequest[] = [
  {
    id: "team-1",
    groupId: "community-hackathons",
    title: "Need backend + analyst for civic tech team",
    author: "Dias",
    description: "We are building a student opportunity dashboard and need one backend engineer plus one data analyst.",
    neededRoles: ["backend", "data analyst"],
    status: "open",
    interestedCount: 4,
  },
  {
    id: "team-2",
    groupId: "community-ai",
    title: "Research team for OCR benchmark",
    author: "Aruzhan",
    description: "Need students who can test OCR quality across screenshots without exposing source links.",
    neededRoles: ["research", "ml", "python"],
    status: "open",
    interestedCount: 3,
  },
];

const universityNodes: UniversityNode[] = [
  {
    id: "nu",
    name: "Nazarbayev University",
    shortName: "NU",
    city: "Astana",
    region: "Akmola / Astana",
    x: 58,
    y: 28,
    strength: 95,
    tier: "strong",
    focus: ["research", "ai", "engineering"],
  },
  {
    id: "kaznu",
    name: "Al-Farabi KazNU",
    shortName: "KazNU",
    city: "Almaty",
    region: "Almaty",
    x: 76,
    y: 72,
    strength: 88,
    tier: "strong",
    focus: ["science", "research", "international"],
  },
  {
    id: "satbayev",
    name: "Satbayev University",
    shortName: "Satbayev",
    city: "Almaty",
    region: "Almaty",
    x: 74,
    y: 70,
    strength: 82,
    tier: "strong",
    focus: ["engineering", "geology", "innovation"],
  },
  {
    id: "enu",
    name: "L.N. Gumilyov ENU",
    shortName: "ENU",
    city: "Astana",
    region: "Akmola / Astana",
    x: 56,
    y: 30,
    strength: 79,
    tier: "mid",
    focus: ["humanities", "policy", "research"],
  },
  {
    id: "aitu",
    name: "Astana IT University",
    shortName: "AITU",
    city: "Astana",
    region: "Akmola / Astana",
    x: 60,
    y: 32,
    strength: 77,
    tier: "mid",
    focus: ["it", "ai", "product"],
  },
  {
    id: "kbtu",
    name: "KBTU",
    shortName: "KBTU",
    city: "Almaty",
    region: "Almaty",
    x: 75,
    y: 71,
    strength: 80,
    tier: "strong",
    focus: ["engineering", "energy", "it"],
  },
  {
    id: "kimep",
    name: "KIMEP University",
    shortName: "KIMEP",
    city: "Almaty",
    region: "Almaty",
    x: 78,
    y: 73,
    strength: 76,
    tier: "mid",
    focus: ["business", "economics", "international"],
  },
  {
    id: "sdu",
    name: "SDU University",
    shortName: "SDU",
    city: "Kaskelen",
    region: "Almaty Region",
    x: 72,
    y: 74,
    strength: 74,
    tier: "mid",
    focus: ["it", "teaching", "applied tech"],
  },
  {
    id: "karu",
    name: "Karaganda University",
    shortName: "KarU",
    city: "Karaganda",
    region: "Karaganda",
    x: 52,
    y: 44,
    strength: 67,
    tier: "mid",
    focus: ["regional research", "education"],
  },
  {
    id: "toraighyrov",
    name: "Toraighyrov University",
    shortName: "Toraighyrov",
    city: "Pavlodar",
    region: "Pavlodar",
    x: 65,
    y: 37,
    strength: 66,
    tier: "mid",
    focus: ["engineering", "regional research", "industry"],
  },
  {
    id: "ektu",
    name: "East Kazakhstan Technical University",
    shortName: "EKTU",
    city: "Oskemen",
    region: "East Kazakhstan",
    x: 84,
    y: 49,
    strength: 63,
    tier: "mid",
    focus: ["metallurgy", "engineering", "regional innovation"],
  },
  {
    id: "atyrau",
    name: "Atyrau University",
    shortName: "Atyrau U",
    city: "Atyrau",
    region: "Atyrau",
    x: 18,
    y: 46,
    strength: 54,
    tier: "weak",
    focus: ["regional access", "education"],
  },
  {
    id: "oral",
    name: "West Kazakhstan University",
    shortName: "WKU",
    city: "Oral",
    region: "West Kazakhstan",
    x: 18,
    y: 28,
    strength: 57,
    tier: "weak",
    focus: ["regional access", "education", "public service"],
  },
  {
    id: "aktobe",
    name: "Aktobe Regional University",
    shortName: "Aktobe RU",
    city: "Aktobe",
    region: "Aktobe",
    x: 31,
    y: 48,
    strength: 56,
    tier: "weak",
    focus: ["regional access", "technical education"],
  },
  {
    id: "taraz",
    name: "Taraz Regional University",
    shortName: "Taraz RU",
    city: "Taraz",
    region: "Zhambyl",
    x: 64,
    y: 78,
    strength: 51,
    tier: "weak",
    focus: ["regional access", "teacher training"],
  },
  {
    id: "auezov",
    name: "M. Auezov South Kazakhstan University",
    shortName: "Auezov",
    city: "Shymkent",
    region: "Turkistan / Shymkent",
    x: 67,
    y: 84,
    strength: 61,
    tier: "mid",
    focus: ["industry", "engineering", "applied research"],
  },
  {
    id: "korkyt",
    name: "Korkyt Ata University",
    shortName: "Korkyt Ata",
    city: "Kyzylorda",
    region: "Kyzylorda",
    x: 52,
    y: 77,
    strength: 55,
    tier: "weak",
    focus: ["regional access", "infrastructure", "education"],
  },
  {
    id: "kostanay",
    name: "Kostanay Regional University",
    shortName: "Kostanay RU",
    city: "Kostanay",
    region: "Kostanay",
    x: 42,
    y: 20,
    strength: 49,
    tier: "weak",
    focus: ["regional access", "agriculture"],
  },
  {
    id: "ualikhanov",
    name: "Ualikhanov University",
    shortName: "Ualikhanov",
    city: "Kokshetau",
    region: "Akmola",
    x: 48,
    y: 23,
    strength: 58,
    tier: "weak",
    focus: ["teacher training", "regional research"],
  },
  {
    id: "mangystau",
    name: "Yessenov University",
    shortName: "Yessenov",
    city: "Aktau",
    region: "Mangystau",
    x: 11,
    y: 58,
    strength: 53,
    tier: "weak",
    focus: ["energy", "regional access", "marine studies"],
  },
];

const architecture = [
  {
    layer: "Frontend",
    description: "Next.js dashboard with personalized feed, trust layer, AI assistant, and demo fallback mode.",
  },
  {
    layer: "API",
    description: "FastAPI is used when available for profile, ingestion, ranking, export, and explanation flows.",
  },
  {
    layer: "Extraction AI",
    description: "Screenshot text is turned into structured opportunity cards by Ollama or local heuristic parsing.",
  },
  {
    layer: "Trust Layer",
    description: "Every card has verified, community verified, or AI extracted trust state.",
  },
  {
    layer: "Recommendation Engine",
    description: "Student profile, goals, geography, and trust signals drive ranking and suggested next actions.",
  },
];

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function labelize(value: string) {
  return value.replaceAll("_", " ");
}

function createDefaultState(): DemoState {
  return {
    profile: defaultProfile,
    opportunities: defaultOpportunities,
    groups: defaultGroups,
    timeline: [],
  };
}

function getLocalState(): DemoState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return createDefaultState();
  }
  try {
    return JSON.parse(raw) as DemoState;
  } catch {
    return createDefaultState();
  }
}

function saveLocalState(state: DemoState) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

function readStoredValue<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStoredValue<T>(key: string, value: T) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(value));
  }
}

function createNotification(title: string, body: string, level: NotificationItem["level"] = "info"): NotificationItem {
  return {
    id: createId("note"),
    title,
    body,
    level,
  };
}

function getProfileCompleteness(profile: Profile) {
  const checks = [
    profile.full_name.trim().length > 1,
    profile.university.trim().length > 1,
    profile.region.trim().length > 1,
    profile.skills.length >= 3,
    profile.interests.length >= 2,
    profile.goals.length >= 2,
    profile.preferred_countries.length >= 1,
    profile.preferred_types.length >= 1,
    typeof profile.gpa === "number",
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function getDeadlineTime(deadline: string) {
  const parsed = Date.parse(deadline);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

function getUrgencyLabel(deadline: string) {
  const diff = getDeadlineTime(deadline) - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days <= 3) return "urgent";
  if (days <= 14) return "soon";
  return "open";
}

function applyProfilePreset(kind: "research" | "founder" | "global", current: Profile): Profile {
  if (kind === "research") {
    return {
      ...current,
      interests: ["ai", "research", "papers", "data science"],
      goals: ["research lab", "international fellowship", "graduate study"],
      preferred_types: ["research", "grant", "program"],
      skills: Array.from(new Set([...current.skills, "python", "research", "data analysis", "machine learning"])),
    };
  }
  if (kind === "founder") {
    return {
      ...current,
      interests: ["startups", "hackathons", "product", "community"],
      goals: ["startup internship", "hackathon wins", "product leadership"],
      preferred_types: ["hackathon", "internship", "competition"],
      skills: Array.from(new Set([...current.skills, "typescript", "pitching", "frontend", "product"])),
    };
  }
  return {
    ...current,
    interests: ["scholarships", "leadership", "study abroad", "impact"],
    goals: ["global fellowship", "international masters", "leadership program"],
    preferred_types: ["grant", "program", "research"],
    preferred_countries: Array.from(new Set([...current.preferred_countries, "United Kingdom", "United States", "Germany"])),
    skills: Array.from(new Set([...current.skills, "public speaking", "leadership", "english"])),
  };
}

function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function computeRecommendations(profile: Profile, opportunities: Opportunity[]): Recommendation[] {
  const profileSkills = new Set(profile.skills.map((item) => item.toLowerCase()));
  const profileInterests = new Set(profile.interests.map((item) => item.toLowerCase()));
  const profileGoals = profile.goals.map((item) => item.toLowerCase());

  return [...opportunities]
    .map((opportunity) => {
      const skillOverlap = opportunity.skills.filter((item) => profileSkills.has(item.toLowerCase())).length;
      const interestOverlap = [...opportunity.tags, opportunity.type].filter((item) =>
        profileInterests.has(item.toLowerCase())
      ).length;
      const goalOverlap = profileGoals.filter((goal) =>
        `${opportunity.title} ${opportunity.description}`.toLowerCase().includes(goal)
      ).length;
      const countryBonus = profile.preferred_countries.includes(opportunity.country) ? 1 : 0;
      const typeBonus = profile.preferred_types.includes(opportunity.type) ? 1 : 0;
      const regionBonus =
        opportunity.country === "Kazakhstan" ||
        opportunity.description.toLowerCase().includes(profile.region.toLowerCase())
          ? 1
          : 0;
      const trustBonus =
        opportunity.verification_status === "verified"
          ? 1
          : opportunity.verification_status === "community_verified"
            ? 0.7
            : 0.35;
      const rawScore =
        0.28 * Math.min(skillOverlap, 4) +
        0.22 * Math.min(interestOverlap, 4) +
        0.14 * goalOverlap +
        0.1 * countryBonus +
        0.08 * typeBonus +
        0.06 * regionBonus +
        0.08 * trustBonus +
        0.12 * opportunity.confidence +
        (profile.gpa && profile.gpa >= 3.5 ? 0.12 : 0);
      const score = Math.min(0.99, Number((rawScore / 1.85).toFixed(2)));
      return {
        opportunity,
        score,
        fit_label: score >= 0.74 ? "high" : score >= 0.52 ? "good" : "stretch",
        explanation_points: [
          `Skill overlap: ${skillOverlap} matching profile signals.`,
          `Interest overlap: ${interestOverlap} based on tags and opportunity type.`,
          `Trust signal: ${opportunity.verification_status} with confidence ${Math.round(opportunity.confidence * 100)}%.`,
        ],
      } satisfies Recommendation;
    })
    .sort((left, right) => right.score - left.score);
}

function buildBootstrap(state: DemoState, mode: "backend" | "demo"): Bootstrap {
  return {
    profile: state.profile,
    recommendations: computeRecommendations(state.profile, state.opportunities),
    groups: state.groups,
    timeline: state.timeline,
    stats: {
      opportunities: state.opportunities.length,
      verified: state.opportunities.filter((item) => item.verification_status === "verified").length,
      community: state.groups.length,
      applications: state.timeline.filter((item) => item.status === "applied").length,
    },
    architecture,
    storage_mode: mode === "backend" ? "backend live mode" : "browser demo mode",
    ai_mode: mode === "backend" ? "backend + Ollama if connected" : "local browser AI fallback",
  };
}

function detectType(text: string) {
  const lowered = text.toLowerCase();
  if (lowered.includes("hackathon")) return "hackathon";
  if (lowered.includes("internship")) return "internship";
  if (lowered.includes("grant") || lowered.includes("scholarship")) return "grant";
  if (lowered.includes("research")) return "research";
  if (lowered.includes("competition") || lowered.includes("contest") || lowered.includes("olympiad")) {
    return "competition";
  }
  return "program";
}

function detectCountry(text: string) {
  const countries = ["Kazakhstan", "United Kingdom", "United States", "Germany", "Singapore", "Turkey", "South Korea"];
  return countries.find((country) => text.toLowerCase().includes(country.toLowerCase())) ?? "Kazakhstan";
}

function detectLevel(text: string) {
  const lowered = text.toLowerCase();
  if (["advanced", "research", "fellows", "leadership"].some((item) => lowered.includes(item))) {
    return "Advanced";
  }
  if (["beginner", "starter", "freshman"].some((item) => lowered.includes(item))) {
    return "Beginner";
  }
  return "Intermediate";
}

function detectDeadline(text: string) {
  const iso = text.match(/20\d{2}-\d{2}-\d{2}/)?.[0];
  if (iso) return iso;
  const human = text.match(
    /(deadline|apply by|applications close|until)[: ]+(\d{1,2}[ ./-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[A-Za-z]+)[ ./-]\d{2,4})/i
  )?.[2];
  return human ?? "2026-05-01";
}

function extractRequirements(text: string) {
  const candidates = text
    .split(/[.\n]/)
    .map((item) => item.trim())
    .filter(
      (item) =>
        item.length > 8 &&
        ["need", "must", "require", "portfolio", "english", "experience", "gpa", "team"].some(
          (token) => item.toLowerCase().includes(token)
        )
    );
  return candidates.slice(0, 4).length > 0 ? candidates.slice(0, 4) : ["Requirements require manual review"];
}

function extractSkills(text: string) {
  const keywords = [
    "python",
    "typescript",
    "react",
    "research",
    "machine learning",
    "data analysis",
    "leadership",
    "public speaking",
    "english",
    "frontend",
    "backend",
    "pitching",
    "product",
  ];
  return keywords.filter((item) => text.toLowerCase().includes(item));
}

function extractTitle(text: string, screenshotName: string) {
  const raw = text.match(/[A-Z][A-Za-z0-9&'()\- /]{8,80}/)?.[0]?.trim();
  if (raw) return raw.replace(/[.:\- ]+$/, "");
  return screenshotName.replace(/\.[^.]+$/, "").replaceAll("-", " ").replaceAll("_", " ");
}

function extractOrganizer(text: string) {
  return (
    text.match(/(?:organizer|by|from)[: ]+([A-Z][A-Za-z0-9&'()\- /]+)/)?.[1]?.trim() ??
    "Organizer TBD"
  );
}

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(16).slice(2, 10)}`;
}

function extractOpportunityFromText(rawText: string, screenshotName: string): Opportunity {
  const type = detectType(rawText);
  const country = detectCountry(rawText);
  const skills = extractSkills(rawText);
  const tags = Array.from(
    new Set([
      type,
      ...skills,
      ...(rawText.toLowerCase().includes("ai") ? ["ai"] : []),
      ...(rawText.toLowerCase().includes("startup") ? ["startup"] : []),
      ...(rawText.toLowerCase().includes("global") ? ["global"] : []),
    ])
  );
  return {
    id: createId("opp"),
    title: extractTitle(rawText, screenshotName),
    organizer: extractOrganizer(rawText),
    type,
    deadline: detectDeadline(rawText),
    country,
    region_scope: country === "Kazakhstan" ? "Kazakhstan" : "International",
    level: detectLevel(rawText),
    description: rawText.slice(0, 240),
    requirements: extractRequirements(rawText),
    skills: skills.length > 0 ? skills : ["communication"],
    tags,
    verification_status: "ai_extracted",
    confidence: Math.min(0.97, Number((0.66 + skills.length * 0.04).toFixed(2))),
    source_label: "Browser AI extracted",
    source_url: null,
    screenshot_name: screenshotName,
    created_at: new Date().toISOString(),
    ai_summary: "Opportunity extracted locally in demo mode and ranked immediately.",
  };
}

function explainLocal(profile: Profile, recommendation: Recommendation): Explanation {
  return {
    summary: `${recommendation.opportunity.title} is a ${recommendation.fit_label} fit for ${profile.full_name} because its skills, focus, and trust level align with the current student profile.`,
    bullets: [
      ...recommendation.explanation_points,
      `Country alignment: ${recommendation.opportunity.country} against preferred countries ${profile.preferred_countries.join(", ") || "not set"}.`,
      `Deadline pressure: the current deadline is ${recommendation.opportunity.deadline}.`,
    ],
    engine_notes: [
      "Local explanation mode is active because backend or Ollama is unavailable.",
      "The browser recommendation engine ranks opportunities from profile overlap and trust signals.",
      "Once FastAPI is online, the same UI will switch to server-side reasoning automatically.",
    ],
    score: recommendation.score,
    fit_label: recommendation.fit_label,
  };
}

function assistantLocal(question: string, profile: Profile, recommendations: Recommendation[]): AssistantPayload {
  const best = recommendations[0];
  const focus = profile.skills.slice(0, 3).join(", ") || "your declared skills";
  const answer = best
    ? `For the question "${question}", the strongest immediate move is to prioritize ${best.opportunity.title}. It scores ${Math.round(best.score * 100)}% because your strengths in ${focus} align with the opportunity type, skill set, and trust level. After that, pair one safer verified option with one stretch option.`
    : `For the question "${question}", first complete your profile and add one opportunity so the assistant can rank concrete next steps.`;

  return {
    answer,
    suggested_actions: [
      "Apply first to a high-fit verified or community-verified card.",
      "Use Verify on AI-extracted cards before trusting deadlines.",
      "Track applied and accepted outcomes to strengthen your success graph.",
    ],
    mode: "local-browser-fallback",
  };
}

function exportCsv(state: DemoState) {
  const header = [
    "title",
    "organizer",
    "type",
    "deadline",
    "country",
    "verification_status",
    "confidence",
    "source_label",
    "description",
  ];
  const rows = state.opportunities.map((item) =>
    [
      item.title,
      item.organizer,
      item.type,
      item.deadline,
      item.country,
      item.verification_status,
      item.confidence,
      item.source_label,
      item.description.replaceAll(",", " "),
    ].join(",")
  );
  const blob = new Blob([[header.join(","), ...rows].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "gold-student-club-opportunities.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

function generateAssistantAnswer(params: {
  question: string;
  profile: Profile;
  recommendations: Recommendation[];
  joinedGroupIds: string[];
  groups: CommunityGroup[];
  timeline: TimelineEvent[];
  savedCount: number;
  universities: UniversityNode[];
  history: AssistantMessage[];
}) {
  const { question, profile, recommendations, joinedGroupIds, groups, timeline, savedCount, universities, history } =
    params;
  const q = question.toLowerCase();
  const top = recommendations.slice(0, 3);
  const urgent = recommendations
    .filter((item) => getUrgencyLabel(item.opportunity.deadline) === "urgent")
    .slice(0, 3);
  const accepted = timeline.filter((item) => item.status === "accepted").length;
  const applied = timeline.filter((item) => item.status === "applied").length;
  const strongestUni = [...universities].sort((a, b) => b.strength - a.strength)[0];
  const weakestUni = [...universities].sort((a, b) => a.strength - b.strength)[0];
  const previousQuestion = history.filter((item) => item.role === "user").slice(-1)[0]?.text;
  const opener = history.length > 2 ? "Following our earlier discussion, " : "Right now, ";

  if (q.includes("university") || q.includes("универ") || q.includes("карта") || q.includes("map") || q.includes("regional")) {
    return {
      answer: `${opener}${strongestUni.name} looks like the strongest mapped ecosystem, while ${weakestUni.name} is closer to the underserved edge. If your target is research, mobility, or stronger networks, anchor your strategy around Astana and Almaty hubs, then use regional equality mode to close the gap from your home region.`,
      suggested_actions: [
        "Compare your region with stronger university hubs on the map.",
        "Target programs connected to Astana and Almaty ecosystems.",
        "Use the map to identify where extra mentorship or exposure is needed.",
      ],
      mode: "local-intent-university-map",
    };
  }

  if (q.includes("community") || q.includes("team") || q.includes("group")) {
    const joinedNames = groups.filter((group) => joinedGroupIds.includes(group.id)).map((group) => group.name);
    return {
      answer: joinedNames.length
        ? `${opener}you are already in ${joinedNames.join(", ")}. The best next move is to comment on active posts, react to team requests, and create one short post describing your skills so teammates can find you faster.`
        : `${opener}you have not joined any community groups yet. Start with Hackathon Team Finder if you want fast collaboration, or AI & Research Circle if your main goal is research and technical growth.`,
      suggested_actions: [
        "Join one relevant group today.",
        "Reply to at least one active post or team request.",
        "Create a short introduction post with your skills and goals.",
      ],
      mode: "local-intent-community",
    };
  }

  if (q.includes("deadline") || q.includes("urgent") || q.includes("soon")) {
    return {
      answer:
        urgent.length > 0
          ? `${opener}your most urgent opportunities are ${urgent.map((item) => item.opportunity.title).join(", ")}. Handle verified or community-verified items first, then confirm any AI-extracted deadlines before preparing documents.`
          : "There are no highly urgent cards right now. Use this time to improve your profile, collect documents, and save 3-5 strong opportunities.",
      suggested_actions: [
        "Sort the feed by deadline.",
        "Verify any AI-extracted urgent card before applying.",
        "Prepare CV, motivation letter, and proof documents in advance.",
      ],
      mode: "local-intent-deadline",
    };
  }

  if (q.includes("chance") || q.includes("fit") || q.includes("apply") || q.includes("best")) {
    const best = top[0];
    return {
      answer: best
        ? `${opener}${best.opportunity.title} is your strongest current target at ${Math.round(best.score * 100)}% fit. It aligns with your profile in ${profile.skills.slice(0, 3).join(", ")}, and its trust status is ${best.opportunity.verification_status}.`
        : "Complete your profile and add opportunities so I can rank your strongest targets.",
      suggested_actions: [
        "Apply first to one high-fit card.",
        "Keep one stretch option in parallel.",
        "Save 3-5 cards as your active shortlist.",
      ],
      mode: "local-intent-fit",
    };
  }

  if (q.includes("profile") || q.includes("improve") || q.includes("gpa") || q.includes("resume")) {
    return {
      answer: `${opener}your profile is strongest around ${profile.skills.slice(0, 3).join(", ")}. To improve recommendation quality and real outcomes, sharpen goals, add measurable evidence like GPA or portfolio signals, and keep your timeline updated with applied and accepted results.`,
      suggested_actions: [
        "Raise profile completeness above 80%.",
        "Add more specific goals like research lab, fellowship, or product internship.",
        "Track accepted or rejected outcomes so the system learns your trajectory.",
      ],
      mode: "local-intent-profile",
    };
  }

  if (q.includes("compare") || q.includes("difference") || q.includes("vs")) {
    const [first, second] = top;
    return {
      answer:
        first && second
          ? `${opener}${first.opportunity.title} is the safer option because it has stronger fit and trust, while ${second.opportunity.title} is better if you want more upside and are comfortable with extra risk.`
          : "I need at least two ranked opportunities in your feed to make a meaningful comparison.",
      suggested_actions: [
        "Use sort by score to inspect safer choices.",
        "Use sort by deadline to identify faster priorities.",
        "Keep one safe and one stretch application in motion.",
      ],
      mode: "local-intent-compare",
    };
  }

  return {
    answer: `${opener}you have ${savedCount} saved opportunities, ${applied} applied events, and ${accepted} accepted events. The strongest next move is to focus on ${top.map((item) => item.opportunity.title).join(", ") || "building a shortlist"}, while using the community module to find teammates and the map to understand stronger university ecosystems in Kazakhstan.${previousQuestion ? ` Your last question was "${previousQuestion}".` : ""}`,
    suggested_actions: [
      "Ask a more specific question about deadlines, fit, profile, teams, or universities.",
      "Save your top opportunities and verify risky ones.",
      "Join a group and add one timeline event this week.",
    ],
    mode: "local-intent-general",
  };
}

export default function HomePage() {
  const profileImportRef = useRef<HTMLInputElement | null>(null);
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [demoState, setDemoState] = useState<DemoState>(createDefaultState());
  const [runtimeMode, setRuntimeMode] = useState<"backend" | "demo">("demo");
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ingestText, setIngestText] = useState(
    "Global Hackathon for Climate Startups. Deadline: 22 Apr 2026. Organizer: Future Labs. Need portfolio, English, team or prototype. Open for Kazakhstan and Central Asia students."
  );
  const [screenshotName, setScreenshotName] = useState("climate-hackathon-screen.png");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState("Platform ready for demo.");
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [assistantQuestion, setAssistantQuestion] = useState(
    "What should I apply to first if I want a strong AI/research trajectory?"
  );
  const [assistantAnswer, setAssistantAnswer] = useState<string>("");
  const [assistantHistory, setAssistantHistory] = useState<AssistantMessage[]>(() =>
    readStoredValue<AssistantMessage[]>(ASSISTANT_HISTORY_KEY, [])
  );
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredValue<ThemeMode>(THEME_KEY, "dark"));
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [fitFilter, setFitFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [sortMode, setSortMode] = useState("score");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showUrgentOnly, setShowUrgentOnly] = useState(false);
  const [showHiddenCards, setShowHiddenCards] = useState(false);
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<string[]>(() =>
    readStoredValue<string[]>(SAVED_KEY, [])
  );
  const [hiddenOpportunityIds, setHiddenOpportunityIds] = useState<string[]>(() =>
    readStoredValue<string[]>(HIDDEN_KEY, [])
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(() =>
    readStoredValue<string[]>(JOINED_GROUPS_KEY, [])
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStoredValue<NotificationItem[]>(NOTIFICATIONS_KEY, [])
  );
  const [opportunityNotes, setOpportunityNotes] = useState<Record<string, string>>(() =>
    readStoredValue<Record<string, string>>(NOTES_KEY, {})
  );
  const [profileDraftStatus, setProfileDraftStatus] = useState("Draft synced locally.");
  const [lastSavedAt, setLastSavedAt] = useState<string>("Not saved yet");
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(() =>
    readStoredValue<CommunityPost[]>(COMMUNITY_POSTS_KEY, defaultCommunityPosts)
  );
  const [communityComments, setCommunityComments] = useState<CommunityComment[]>(() =>
    readStoredValue<CommunityComment[]>(COMMUNITY_COMMENTS_KEY, defaultCommunityComments)
  );
  const [teamRequests, setTeamRequests] = useState<TeamRequest[]>(() =>
    readStoredValue<TeamRequest[]>(TEAM_REQUESTS_KEY, defaultTeamRequests)
  );
  const [selectedCommunityGroupId, setSelectedCommunityGroupId] = useState("all");
  const [communityPostText, setCommunityPostText] = useState("");
  const [communityPostTags, setCommunityPostTags] = useState("team, research");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [teamTitle, setTeamTitle] = useState("Need 1 frontend + 1 researcher for student opportunity project");
  const [teamDescription, setTeamDescription] = useState(
    "We are building a student opportunity platform and need contributors for product, research, and demo preparation."
  );
  const [teamRoles, setTeamRoles] = useState("frontend, research");
  const [selectedUniversityTier, setSelectedUniversityTier] = useState<"all" | "strong" | "mid" | "weak">("all");
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>(universityNodes[0]?.id ?? "");

  function applyDemoState(nextState: DemoState, nextMessage?: string) {
    saveLocalState(nextState);
    setDemoState(nextState);
    setBootstrap(buildBootstrap(nextState, "demo"));
    setProfile(nextState.profile);
    setRuntimeMode("demo");
    if (nextMessage) {
      setStatusMessage(nextMessage);
    }
  }

  function pushNotification(title: string, body: string, level: NotificationItem["level"] = "info") {
    setNotifications((current) => [createNotification(title, body, level), ...current].slice(0, 12));
  }

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  function toggleSavedOpportunity(opportunityId: string) {
    setSavedOpportunityIds((current) => {
      const exists = current.includes(opportunityId);
      const next = exists ? current.filter((item) => item !== opportunityId) : [opportunityId, ...current];
      pushNotification(
        exists ? "Removed from saved list" : "Saved opportunity",
        exists
          ? "The opportunity was removed from your shortlist."
          : "The opportunity was added to your shortlist for quick access.",
        exists ? "info" : "success"
      );
      return next;
    });
  }

  function toggleHiddenOpportunity(opportunityId: string) {
    setHiddenOpportunityIds((current) => {
      const exists = current.includes(opportunityId);
      const next = exists ? current.filter((item) => item !== opportunityId) : [opportunityId, ...current];
      pushNotification(
        exists ? "Opportunity restored" : "Opportunity hidden",
        exists ? "The card is visible in the feed again." : "The card was removed from the default feed view.",
        "warning"
      );
      return next;
    });
  }

  function toggleGroupMembership(groupId: string) {
    setJoinedGroupIds((current) => {
      const exists = current.includes(groupId);
      const next = exists ? current.filter((item) => item !== groupId) : [groupId, ...current];
      pushNotification(
        exists ? "Left community group" : "Joined community group",
        exists ? "You left the selected group." : "You joined the selected community and can now track it in your profile.",
        exists ? "info" : "success"
      );
      return next;
    });
  }

  function resetProfile() {
    setProfile(defaultProfile);
    writeStoredValue(PROFILE_DRAFT_KEY, defaultProfile);
    setProfileDraftStatus("Profile reset to default template.");
    pushNotification("Profile reset", "The profile draft was restored to the default student template.", "warning");
  }

  function applyPreset(kind: "research" | "founder" | "global") {
    const next = applyProfilePreset(kind, profile);
    setProfile(next);
    pushNotification(
      "Preset applied",
      `${kind} preset updated your profile signals, preferences, and goals.`,
      "success"
    );
  }

  function exportProfileJson() {
    downloadJson("gold-student-club-profile.json", profile);
    pushNotification("Profile exported", "Your profile was downloaded as a JSON file.", "success");
  }

  async function importProfileJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Profile;
      setProfile({
        ...defaultProfile,
        ...parsed,
      });
      pushNotification("Profile imported", "The selected JSON file replaced the current profile draft.", "success");
    } catch {
      pushNotification("Import failed", "The selected file is not a valid profile JSON export.", "warning");
    } finally {
      if (profileImportRef.current) {
        profileImportRef.current.value = "";
      }
    }
  }

  function saveOpportunityNote(opportunityId: string, note: string) {
    setOpportunityNotes((current) => ({ ...current, [opportunityId]: note }));
  }

  function clearNotifications() {
    setNotifications([]);
  }

  function createCommunityPost() {
    const targetGroupId =
      selectedCommunityGroupId === "all" ? bootstrap?.groups[0]?.id ?? "community-ai" : selectedCommunityGroupId;
    const nextPost: CommunityPost = {
      id: createId("post"),
      groupId: targetGroupId,
      author: profile.full_name || "Anonymous student",
      content: communityPostText.trim(),
      tags: splitList(communityPostTags),
      createdAt: new Date().toISOString(),
      likes: 0,
    };
    if (nextPost.content.length < 12) {
      pushNotification("Post is too short", "Write a more specific community post before publishing.", "warning");
      return;
    }
    setCommunityPosts((current) => [nextPost, ...current]);
    setCommunityPostText("");
    pushNotification("Community post published", "Your post is now visible inside the local community feed.", "success");
  }

  function likeCommunityPost(postId: string) {
    setCommunityPosts((current) =>
      current.map((post) => (post.id === postId ? { ...post, likes: post.likes + 1 } : post))
    );
  }

  function addCommunityComment(postId: string) {
    const body = (commentDrafts[postId] ?? "").trim();
    if (body.length < 4) {
      pushNotification("Comment is too short", "Write a bit more before sending your comment.", "warning");
      return;
    }
    const nextComment: CommunityComment = {
      id: createId("comment"),
      postId,
      author: profile.full_name || "Anonymous student",
      body,
      createdAt: new Date().toISOString(),
    };
    setCommunityComments((current) => [nextComment, ...current]);
    setCommentDrafts((current) => ({ ...current, [postId]: "" }));
    pushNotification("Comment added", "Your comment was added to the community discussion.", "success");
  }

  function createTeamRequest() {
    const targetGroupId =
      selectedCommunityGroupId === "all" ? bootstrap?.groups[0]?.id ?? "community-hackathons" : selectedCommunityGroupId;
    if (teamTitle.trim().length < 8 || teamDescription.trim().length < 16) {
      pushNotification("Team request incomplete", "Add a clearer title and description for the team request.", "warning");
      return;
    }
    const nextRequest: TeamRequest = {
      id: createId("team"),
      groupId: targetGroupId,
      title: teamTitle.trim(),
      author: profile.full_name || "Anonymous student",
      description: teamDescription.trim(),
      neededRoles: splitList(teamRoles),
      status: "open",
      interestedCount: 0,
    };
    setTeamRequests((current) => [nextRequest, ...current]);
    pushNotification("Team request created", "Your team finder request is now active.", "success");
  }

  function expressInterest(teamId: string) {
    setTeamRequests((current) =>
      current.map((request) =>
        request.id === teamId ? { ...request, interestedCount: request.interestedCount + 1 } : request
      )
    );
    pushNotification("Interest sent", "You expressed interest in joining this team.", "success");
  }

  function toggleTeamStatus(teamId: string) {
    setTeamRequests((current) =>
      current.map((request) =>
        request.id === teamId
          ? { ...request, status: request.status === "open" ? "closed" : "open" }
          : request
      )
    );
  }

  async function loadBootstrap() {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/bootstrap`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Bootstrap failed");
      }
      const payload: Bootstrap = await response.json();
      setBootstrap(payload);
      setProfile(payload.profile);
      setRuntimeMode("backend");
      setLastSavedAt(new Date().toLocaleTimeString());
      setStatusMessage("Backend connected. Live server mode is active.");
    } catch {
      const local = getLocalState();
      const draft = readStoredValue<Profile>(PROFILE_DRAFT_KEY, local.profile);
      applyDemoState(
        { ...local, profile: draft },
        "Backend is unavailable, so local demo mode is active. AI, verification, recommendations, timeline, and export still work in the browser."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBootstrap();
  }, []);

  useEffect(() => {
    document.body.dataset.theme = theme;
    writeStoredValue(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    writeStoredValue(SAVED_KEY, savedOpportunityIds);
  }, [savedOpportunityIds]);

  useEffect(() => {
    writeStoredValue(HIDDEN_KEY, hiddenOpportunityIds);
  }, [hiddenOpportunityIds]);

  useEffect(() => {
    writeStoredValue(JOINED_GROUPS_KEY, joinedGroupIds);
  }, [joinedGroupIds]);

  useEffect(() => {
    writeStoredValue(NOTIFICATIONS_KEY, notifications.slice(0, 12));
  }, [notifications]);

  useEffect(() => {
    writeStoredValue(NOTES_KEY, opportunityNotes);
  }, [opportunityNotes]);

  useEffect(() => {
    writeStoredValue(ASSISTANT_HISTORY_KEY, assistantHistory.slice(-12));
  }, [assistantHistory]);

  useEffect(() => {
    writeStoredValue(PROFILE_DRAFT_KEY, profile);
    setProfileDraftStatus("Draft synced locally.");
  }, [profile]);

  useEffect(() => {
    writeStoredValue(COMMUNITY_POSTS_KEY, communityPosts);
  }, [communityPosts]);

  useEffect(() => {
    writeStoredValue(COMMUNITY_COMMENTS_KEY, communityComments);
  }, [communityComments]);

  useEffect(() => {
    writeStoredValue(TEAM_REQUESTS_KEY, teamRequests);
  }, [teamRequests]);

  async function saveProfile() {
    try {
      setSaving(true);
      if (runtimeMode === "backend") {
        const response = await fetch(`${API_BASE}/api/profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        });
        if (!response.ok) {
          throw new Error("Profile save failed");
        }
        setStatusMessage("Student profile updated on the backend.");
        setLastSavedAt(new Date().toLocaleTimeString());
        setProfileDraftStatus("Profile saved to backend.");
        pushNotification("Profile saved", "Your profile was saved to the live backend.", "success");
        await loadBootstrap();
        return;
      }

      applyDemoState(
        { ...demoState, profile },
        "Profile updated in local demo mode. Recommendation engine re-ranked the feed."
      );
      setLastSavedAt(new Date().toLocaleTimeString());
      setProfileDraftStatus("Profile saved to local demo storage.");
      pushNotification("Profile saved", "Your profile was saved locally and the feed was refreshed.", "success");
    } catch {
      applyDemoState(
        { ...demoState, profile },
        "Backend save failed, but the profile was saved in local demo mode."
      );
      setLastSavedAt(new Date().toLocaleTimeString());
      setProfileDraftStatus("Profile saved locally after backend failure.");
      pushNotification("Profile fallback save", "Backend failed, so your profile was stored locally.", "warning");
    } finally {
      setSaving(false);
    }
  }

  async function ingestOpportunity() {
    try {
      if (runtimeMode === "backend") {
        const body = new FormData();
        body.append("raw_text", ingestText);
        body.append("screenshot_name", screenshotName);
        if (uploadedFile) {
          body.append("uploaded_file", uploadedFile);
        }
        const response = await fetch(`${API_BASE}/api/ingest`, {
          method: "POST",
          body,
        });
        if (!response.ok) {
          throw new Error("Ingest failed");
        }
        const payload = await response.json();
        setStatusMessage(
          `AI extracted "${payload.opportunity.title}" using ${payload.extraction_mode}. Feed updated.`
        );
        pushNotification("AI extraction complete", `Parsed ${payload.opportunity.title} from the provided content.`, "success");
        await loadBootstrap();
        return;
      }

      const opportunity = extractOpportunityFromText(ingestText, screenshotName);
      applyDemoState(
        { ...demoState, opportunities: [opportunity, ...demoState.opportunities] },
        `Local AI extracted "${opportunity.title}" and pushed it into the personalized feed.`
      );
      pushNotification("Local AI extraction", `${opportunity.title} was created in browser mode.`, "success");
    } catch {
      const opportunity = extractOpportunityFromText(ingestText, screenshotName);
      applyDemoState(
        { ...demoState, opportunities: [opportunity, ...demoState.opportunities] },
        `Backend extraction failed, so browser AI extracted "${opportunity.title}" instead.`
      );
      pushNotification("Fallback extraction", `${opportunity.title} was extracted locally after backend failure.`, "warning");
    }
  }

  async function explainOpportunity(opportunityId: string) {
    const fallback = () => {
      const recommendation = computeRecommendations(demoState.profile, demoState.opportunities).find(
        (item) => item.opportunity.id === opportunityId
      );
      if (!recommendation) return;
      setExplanation(explainLocal(demoState.profile, recommendation));
      setStatusMessage("Local explanation layer updated.");
    };

    try {
      if (runtimeMode === "backend") {
        const response = await fetch(`${API_BASE}/api/explain`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: profile.id,
            opportunity_id: opportunityId,
          }),
        });
        if (!response.ok) {
          throw new Error("Explain failed");
        }
        const payload: Explanation = await response.json();
        setExplanation(payload);
        setStatusMessage("Copilot-style reasonability panel updated from backend.");
        pushNotification("Explanation ready", "AI reasoning was generated for the selected opportunity.", "info");
        return;
      }

      fallback();
    } catch {
      fallback();
      setStatusMessage("Backend explanation failed, so local explanation mode was used.");
      pushNotification("Local explanation mode", "The site used browser reasoning instead of backend explanation.", "warning");
    }
  }

  async function markEvent(opportunityId: string, status: TimelineEvent["status"]) {
    const localEvent: TimelineEvent = {
      id: createId("event"),
      student_id: profile.id,
      opportunity_id: opportunityId,
      status,
      note: `User marked this opportunity as ${status}.`,
      created_at: new Date().toISOString(),
    };

    try {
      if (runtimeMode === "backend") {
        const response = await fetch(`${API_BASE}/api/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(localEvent),
        });
        if (!response.ok) {
          throw new Error("Event failed");
        }
        setStatusMessage(`Success graph updated with "${status}" event.`);
        pushNotification("Timeline updated", `Added "${status}" to the student success graph.`, "success");
        await loadBootstrap();
        return;
      }

      applyDemoState(
        { ...demoState, timeline: [localEvent, ...demoState.timeline] },
        `Success graph updated in local mode with "${status}" event.`
      );
      pushNotification("Timeline updated", `Added "${status}" in local mode.`, "success");
    } catch {
      applyDemoState(
        { ...demoState, timeline: [localEvent, ...demoState.timeline] },
        "Backend event save failed, but the success graph was updated locally."
      );
      pushNotification("Timeline fallback", "Event tracking switched to local mode.", "warning");
    }
  }

  async function askAssistant() {
    const fallback = () => {
      const local = generateAssistantAnswer({
        question: assistantQuestion,
        profile: demoState.profile,
        recommendations: computeRecommendations(demoState.profile, demoState.opportunities),
        joinedGroupIds,
        groups: bootstrap?.groups ?? demoState.groups,
        timeline: bootstrap?.timeline ?? demoState.timeline,
        savedCount: savedOpportunityIds.length,
        universities: universityNodes,
        history: assistantHistory,
      });
      setAssistantHistory((current) => [
        ...current,
        { id: createId("assistant-user"), role: "user", text: assistantQuestion },
        { id: createId("assistant-bot"), role: "assistant", text: local.answer },
      ]);
      setAssistantAnswer(`${local.answer}\n\nNext actions:\n- ${local.suggested_actions.join("\n- ")}`);
    };

    try {
      if (runtimeMode === "backend") {
        const response = await fetch(`${API_BASE}/api/assistant`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: assistantQuestion,
            student_id: profile.id,
          }),
        });
        if (!response.ok) {
          throw new Error("Assistant failed");
        }
        const payload: AssistantPayload = await response.json();
        setAssistantHistory((current) => [
          ...current,
          { id: createId("assistant-user"), role: "user", text: assistantQuestion },
          { id: createId("assistant-bot"), role: "assistant", text: payload.answer },
        ]);
        setAssistantAnswer(
          `${payload.answer}\n\nNext actions:\n- ${payload.suggested_actions.join("\n- ")}`
        );
        setStatusMessage(`AI assistant answered in ${payload.mode} mode.`);
        pushNotification("Assistant response ready", "The strategy copilot answered your question.", "info");
        return;
      }

      fallback();
      setStatusMessage("Local strategy assistant answered successfully.");
      pushNotification("Local assistant mode", "The strategy copilot answered using browser mode.", "info");
    } catch {
      fallback();
      setStatusMessage("Backend assistant failed, so local strategy assistant was used.");
      pushNotification("Assistant fallback", "The strategy copilot switched to browser mode.", "warning");
    }
  }

  async function verifyOpportunity(opportunityId: string) {
    const applyLocalVerification = () => {
      const updated = demoState.opportunities.map((item) =>
        item.id === opportunityId
          ? {
              ...item,
              verification_status: "community_verified" as const,
              confidence: Math.min(0.99, Number((item.confidence + 0.08).toFixed(2))),
              source_label: "Community verified",
            }
          : item
      );
      const event: TimelineEvent = {
        id: createId("event"),
        student_id: profile.id,
        opportunity_id: opportunityId,
        status: "verified",
        note: "Opportunity trust was upgraded by local verification.",
        created_at: new Date().toISOString(),
      };
      applyDemoState(
        { ...demoState, opportunities: updated, timeline: [event, ...demoState.timeline] },
        "Trust layer updated locally. Opportunity is now community verified."
      );
    };

    try {
      if (runtimeMode === "backend") {
        const response = await fetch(`${API_BASE}/api/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            opportunity_id: opportunityId,
            verified: true,
            note: "Verified by community vote in demo mode.",
          }),
        });
        if (!response.ok) {
          throw new Error("Verify failed");
        }
        setStatusMessage("Trust layer upgraded the opportunity to community verified.");
        pushNotification("Verification updated", "The selected opportunity moved to community verified.", "success");
        await loadBootstrap();
        return;
      }

      applyLocalVerification();
    } catch {
      applyLocalVerification();
      setStatusMessage("Backend verification failed, so local trust verification was applied.");
      pushNotification("Local verification", "Trust verification was applied in browser mode.", "warning");
    }
  }

  function exportOpportunities() {
    if (runtimeMode === "backend") {
      window.open(`${API_BASE}/api/export/excel`, "_blank");
      return;
    }
    exportCsv(demoState);
    setStatusMessage("CSV exported from local demo mode.");
  }

  function updateProfile<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  const allRecommendations = bootstrap?.recommendations ?? [];
  let visibleRecommendations = allRecommendations.filter((item) => {
    const isSaved = savedOpportunityIds.includes(item.opportunity.id);
    const isHidden = hiddenOpportunityIds.includes(item.opportunity.id);
    const matchesSearch =
      searchQuery.trim().length === 0 ||
      `${item.opportunity.title} ${item.opportunity.organizer} ${item.opportunity.description} ${item.opportunity.tags.join(" ")}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || item.opportunity.type === typeFilter;
    const matchesVerification =
      verificationFilter === "all" || item.opportunity.verification_status === verificationFilter;
    const matchesFit = fitFilter === "all" || item.fit_label === fitFilter;
    const matchesCountry = countryFilter === "all" || item.opportunity.country === countryFilter;
    const matchesSaved = !showSavedOnly || isSaved;
    const matchesUrgency = !showUrgentOnly || getUrgencyLabel(item.opportunity.deadline) !== "open";
    const matchesVisibility = showHiddenCards ? isHidden : !isHidden;
    return (
      matchesSearch &&
      matchesType &&
      matchesVerification &&
      matchesFit &&
      matchesCountry &&
      matchesSaved &&
      matchesUrgency &&
      matchesVisibility
    );
  });

  if (sortMode === "deadline") {
    visibleRecommendations = [...visibleRecommendations].sort(
      (left, right) => getDeadlineTime(left.opportunity.deadline) - getDeadlineTime(right.opportunity.deadline)
    );
  } else if (sortMode === "confidence") {
    visibleRecommendations = [...visibleRecommendations].sort(
      (left, right) => right.opportunity.confidence - left.opportunity.confidence
    );
  } else if (sortMode === "title") {
    visibleRecommendations = [...visibleRecommendations].sort((left, right) =>
      left.opportunity.title.localeCompare(right.opportunity.title)
    );
  }

  const profileCompleteness = getProfileCompleteness(profile);
  const savedCount = savedOpportunityIds.length;
  const hiddenCount = hiddenOpportunityIds.length;
  const joinedCount = joinedGroupIds.length;
  const urgentCount = allRecommendations.filter(
    (item) => getUrgencyLabel(item.opportunity.deadline) === "urgent"
  ).length;
  const strongMatchCount = allRecommendations.filter((item) => item.fit_label === "high").length;
  const countryOptions = Array.from(new Set(allRecommendations.map((item) => item.opportunity.country))).sort();
  const visibleCommunityPosts = communityPosts.filter(
    (post) => selectedCommunityGroupId === "all" || post.groupId === selectedCommunityGroupId
  );
  const visibleTeamRequests = teamRequests.filter(
    (request) => selectedCommunityGroupId === "all" || request.groupId === selectedCommunityGroupId
  );
  const visibleUniversities = universityNodes.filter(
    (uni) => selectedUniversityTier === "all" || uni.tier === selectedUniversityTier
  );
  const selectedUniversity =
    visibleUniversities.find((uni) => uni.id === selectedUniversityId) ?? visibleUniversities[0] ?? null;
  const strongestUniversities = [...universityNodes]
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 3);
  const weakestUniversities = [...universityNodes]
    .sort((a, b) => a.strength - b.strength)
    .slice(0, 3);

  return (
    <main className="page-shell">
      <input
        ref={profileImportRef}
        type="file"
        accept="application/json"
        className="visually-hidden"
        onChange={(event) => void importProfileJson(event)}
      />
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />

      <section className="hero-section">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="hero-topbar">
            <span className="eyebrow">Gold Student Club</span>
            <div className="theme-cluster">
              <span className="theme-status">{theme === "dark" ? "Dark mode" : "Light mode"}</span>
              <button className="theme-button" onClick={toggleTheme}>
                {theme === "dark" ? "Switch to Light" : "Switch to Dark"}
              </button>
            </div>
          </div>
          <h1>AI Career Operating System for students across Kazakhstan</h1>
          <p>
            A single platform that collects, verifies, structures, and personalizes grants,
            internships, hackathons, research programs, and career growth paths.
          </p>

          <div className="hero-pills">
            <span>{bootstrap?.ai_mode ?? "AI layer loading"}</span>
            <span>{bootstrap?.storage_mode ?? "Storage loading"}</span>
            <span>{runtimeMode === "backend" ? "Live backend mode" : "Offline demo mode"}</span>
          </div>

          <div className="hero-actions">
            <button className="primary-button" onClick={() => void saveProfile()} disabled={saving}>
              {saving ? "Saving..." : "Activate Personalized Feed"}
            </button>
            <button className="secondary-button" onClick={exportOpportunities}>
              Export Excel-ready CSV
            </button>
            <button className="secondary-button" onClick={exportProfileJson}>
              Export profile JSON
            </button>
            <button className="secondary-button" onClick={() => profileImportRef.current?.click()}>
              Import profile JSON
            </button>
          </div>
        </motion.div>

        <motion.div
          className="hero-panel"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="hero-panel-header">
            <strong>Live MVP Dashboard</strong>
            <span>{statusMessage}</span>
          </div>

          <div className="stats-grid">
            {Object.entries(bootstrap?.stats ?? {}).map(([key, value]) => (
              <div className="stat-card" key={key}>
                <span>{labelize(key)}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className="stat-card">
              <span>profile completeness</span>
              <strong>{profileCompleteness}%</strong>
            </div>
            <div className="stat-card">
              <span>saved shortlist</span>
              <strong>{savedCount}</strong>
            </div>
            <div className="stat-card">
              <span>urgent deadlines</span>
              <strong>{urgentCount}</strong>
            </div>
            <div className="stat-card">
              <span>joined communities</span>
              <strong>{joinedCount}</strong>
            </div>
          </div>

          <div className="signal-list">
            <div>
              <span className="signal-label">Regional equality mode</span>
              <strong>On</strong>
            </div>
            <div>
              <span className="signal-label">Anti-fake system</span>
              <strong>Trust score active</strong>
            </div>
            <div>
              <span className="signal-label">Career agent</span>
              <strong>{runtimeMode === "backend" ? "Server AI active" : "Local AI active"}</strong>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="dashboard-grid">
        <motion.div
          className="card glass-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div className="card-header">
            <div>
              <span className="eyebrow">Student Profile System</span>
              <h2>Personalization core</h2>
            </div>
            <span className="chip">{profile.region || "Region"}</span>
          </div>

          <div className="form-grid">
            <label>
              Full name
              <input value={profile.full_name} onChange={(event) => updateProfile("full_name", event.target.value)} />
            </label>
            <label>
              University
              <input value={profile.university} onChange={(event) => updateProfile("university", event.target.value)} />
            </label>
            <label>
              Region
              <input value={profile.region} onChange={(event) => updateProfile("region", event.target.value)} />
            </label>
            <label>
              GPA
              <input
                type="number"
                step="0.01"
                value={profile.gpa ?? ""}
                onChange={(event) => updateProfile("gpa", event.target.value ? Number(event.target.value) : null)}
              />
            </label>
            <label className="full-span">
              Skills
              <input value={profile.skills.join(", ")} onChange={(event) => updateProfile("skills", splitList(event.target.value))} />
            </label>
            <label className="full-span">
              Interests
              <input value={profile.interests.join(", ")} onChange={(event) => updateProfile("interests", splitList(event.target.value))} />
            </label>
            <label className="full-span">
              Goals
              <input value={profile.goals.join(", ")} onChange={(event) => updateProfile("goals", splitList(event.target.value))} />
            </label>
            <label className="full-span">
              Preferred countries
              <input
                value={profile.preferred_countries.join(", ")}
                onChange={(event) => updateProfile("preferred_countries", splitList(event.target.value))}
              />
            </label>
            <label className="full-span">
              Preferred types
              <input
                value={profile.preferred_types.join(", ")}
                onChange={(event) => updateProfile("preferred_types", splitList(event.target.value))}
              />
            </label>
          </div>

          <div className="micro-grid">
            <div className="mini-panel">
              <strong>Draft status</strong>
              <p>{profileDraftStatus}</p>
              <small>Last save: {lastSavedAt}</small>
            </div>
            <div className="mini-panel">
              <strong>Quick presets</strong>
              <div className="button-row">
                <button className="secondary-button" onClick={() => applyPreset("research")}>
                  Research
                </button>
                <button className="secondary-button" onClick={() => applyPreset("founder")}>
                  Founder
                </button>
                <button className="secondary-button" onClick={() => applyPreset("global")}>
                  Global
                </button>
              </div>
            </div>
            <div className="mini-panel">
              <strong>Quick skills</strong>
              <div className="chip-grid">
                {["python", "frontend", "leadership", "machine learning", "pitching"].map((skill) => (
                  <button
                    className="chip-button"
                    key={skill}
                    onClick={() =>
                      updateProfile("skills", Array.from(new Set([...profile.skills, skill])))
                    }
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            </div>
            <div className="mini-panel">
              <strong>Quick interests</strong>
              <div className="chip-grid">
                {["research", "hackathons", "scholarships", "startups", "study abroad"].map((interest) => (
                  <button
                    className="chip-button"
                    key={interest}
                    onClick={() =>
                      updateProfile("interests", Array.from(new Set([...profile.interests, interest])))
                    }
                  >
                    + {interest}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="inline-actions">
            <button className="primary-button" onClick={() => void saveProfile()} disabled={saving}>
              Save profile
            </button>
            <button className="secondary-button" onClick={resetProfile}>
              Reset profile
            </button>
            <p>Profile powers ranking, trust interpretation, and career strategy in both live and demo mode.</p>
          </div>
        </motion.div>

        <motion.div
          className="card gradient-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="card-header">
            <div>
              <span className="eyebrow">AI Scraper + Extractor</span>
              <h2>Screenshot to opportunity</h2>
            </div>
            <span className="chip">No site address needed</span>
          </div>

          <label>
            Screenshot label
            <input value={screenshotName} onChange={(event) => setScreenshotName(event.target.value)} />
          </label>
          <label>
            Raw text from screenshot or PDF
            <textarea value={ingestText} onChange={(event) => setIngestText(event.target.value)} />
          </label>
          <label>
            Optional local screenshot
            <input type="file" accept="image/*" onChange={(event) => setUploadedFile(event.target.files?.[0] ?? null)} />
          </label>

          <div className="inline-actions">
            <button className="primary-button" onClick={() => void ingestOpportunity()}>
              Run local AI extraction
            </button>
            <p>
              {uploadedFile
                ? `Screenshot attached: ${uploadedFile.name}`
                : "If backend is offline, the browser still extracts title, type, deadline, and trust state."}
            </p>
          </div>
        </motion.div>
      </section>

      <section className="feed-grid">
        <motion.div
          className="card feed-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className="card-header">
            <div>
              <span className="eyebrow">Opportunity Engine</span>
              <h2>Personalized opportunity feed</h2>
            </div>
            <span className="chip">{loading ? "Loading" : `${visibleRecommendations.length} visible`}</span>
          </div>

          <div className="filters-grid">
            <label>
              Search
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search title, organizer, tags" />
            </label>
            <label>
              Type
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="all">All</option>
                <option value="grant">Grant</option>
                <option value="internship">Internship</option>
                <option value="hackathon">Hackathon</option>
                <option value="competition">Competition</option>
                <option value="research">Research</option>
                <option value="program">Program</option>
              </select>
            </label>
            <label>
              Verification
              <select value={verificationFilter} onChange={(event) => setVerificationFilter(event.target.value)}>
                <option value="all">All</option>
                <option value="verified">Verified</option>
                <option value="community_verified">Community verified</option>
                <option value="ai_extracted">AI extracted</option>
              </select>
            </label>
            <label>
              Fit
              <select value={fitFilter} onChange={(event) => setFitFilter(event.target.value)}>
                <option value="all">All</option>
                <option value="high">High</option>
                <option value="good">Good</option>
                <option value="stretch">Stretch</option>
              </select>
            </label>
            <label>
              Country
              <select value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}>
                <option value="all">All</option>
                {countryOptions.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort
              <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                <option value="score">Best score</option>
                <option value="deadline">Deadline</option>
                <option value="confidence">Confidence</option>
                <option value="title">Title</option>
              </select>
            </label>
          </div>

          <div className="toggle-row">
            <button className={showSavedOnly ? "primary-button" : "secondary-button"} onClick={() => setShowSavedOnly((current) => !current)}>
              Saved only
            </button>
            <button className={showUrgentOnly ? "primary-button" : "secondary-button"} onClick={() => setShowUrgentOnly((current) => !current)}>
              Urgent only
            </button>
            <button className={showHiddenCards ? "primary-button" : "secondary-button"} onClick={() => setShowHiddenCards((current) => !current)}>
              {showHiddenCards ? "Viewing hidden" : "Show hidden"}
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("all");
                setVerificationFilter("all");
                setFitFilter("all");
                setCountryFilter("all");
                setSortMode("score");
                setShowSavedOnly(false);
                setShowUrgentOnly(false);
                setShowHiddenCards(false);
              }}
            >
              Clear filters
            </button>
          </div>

          <div className="feed-list">
            {visibleRecommendations.map((item) => (
              <motion.article
                className="opportunity-card"
                key={item.opportunity.id}
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 160, damping: 16 }}
              >
                <div className="opportunity-topline">
                  <span className={`fit-badge fit-${item.fit_label}`}>{item.fit_label} fit</span>
                  <span className="trust-badge">{item.opportunity.verification_status}</span>
                </div>

                <h3>{item.opportunity.title}</h3>
                <p>{item.opportunity.description}</p>

                <div className="meta-grid">
                  <div>
                    <span>Organizer</span>
                    <strong>{item.opportunity.organizer}</strong>
                  </div>
                  <div>
                    <span>Deadline</span>
                    <strong>{item.opportunity.deadline}</strong>
                  </div>
                  <div>
                    <span>Country</span>
                    <strong>{item.opportunity.country}</strong>
                  </div>
                  <div>
                    <span>Match score</span>
                    <strong>{Math.round(item.score * 100)}%</strong>
                  </div>
                  <div>
                    <span>Urgency</span>
                    <strong>{getUrgencyLabel(item.opportunity.deadline)}</strong>
                  </div>
                  <div>
                    <span>Saved</span>
                    <strong>{savedOpportunityIds.includes(item.opportunity.id) ? "yes" : "no"}</strong>
                  </div>
                </div>

                <div className="tag-row">
                  {item.opportunity.tags.slice(0, 5).map((tag) => (
                    <span className="tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="action-row">
                  <button className="secondary-button" onClick={() => void explainOpportunity(item.opportunity.id)}>
                    Why this?
                  </button>
                  <button className="secondary-button" onClick={() => toggleSavedOpportunity(item.opportunity.id)}>
                    {savedOpportunityIds.includes(item.opportunity.id) ? "Unsave" : "Save"}
                  </button>
                  <button className="secondary-button" onClick={() => void verifyOpportunity(item.opportunity.id)}>
                    Verify
                  </button>
                  <button className="primary-button" onClick={() => void markEvent(item.opportunity.id, "applied")}>
                    Apply intent
                  </button>
                  <button className="secondary-button" onClick={() => void markEvent(item.opportunity.id, "accepted")}>
                    Accepted
                  </button>
                  <button className="secondary-button" onClick={() => void markEvent(item.opportunity.id, "rejected")}>
                    Rejected
                  </button>
                  <button className="secondary-button" onClick={() => toggleHiddenOpportunity(item.opportunity.id)}>
                    {hiddenOpportunityIds.includes(item.opportunity.id) ? "Restore" : "Hide"}
                  </button>
                </div>

                <label>
                  Personal note
                  <textarea
                    value={opportunityNotes[item.opportunity.id] ?? ""}
                    onChange={(event) => saveOpportunityNote(item.opportunity.id, event.target.value)}
                    placeholder="Add why this matters, what documents you need, or your application plan"
                  />
                </label>
              </motion.article>
            ))}
          </div>
        </motion.div>

        <motion.div className="side-stack" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="card side-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Command Center</span>
                <h2>Readiness and alerts</h2>
              </div>
              <button className="secondary-button" onClick={clearNotifications}>
                Clear alerts
              </button>
            </div>

            <div className="mini-stat-grid">
              <div className="mini-panel">
                <strong>{profileCompleteness}%</strong>
                <p>profile completeness</p>
              </div>
              <div className="mini-panel">
                <strong>{strongMatchCount}</strong>
                <p>high-fit opportunities</p>
              </div>
              <div className="mini-panel">
                <strong>{savedCount}</strong>
                <p>saved shortlist</p>
              </div>
              <div className="mini-panel">
                <strong>{hiddenCount}</strong>
                <p>hidden cards</p>
              </div>
            </div>

            <div className="notification-list">
              {notifications.length === 0 ? (
                <div className="notification-item">
                  <strong>No alerts yet</strong>
                  <span>Save, verify, apply, or import a profile to build your activity feed.</span>
                </div>
              ) : (
                notifications.map((item) => (
                  <div className={`notification-item level-${item.level}`} key={item.id}>
                    <strong>{item.title}</strong>
                    <span>{item.body}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card side-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Copilot Reasonability</span>
                <h2>AI explanation layer</h2>
              </div>
            </div>

            {explanation ? (
              <>
                <p className="side-summary">{explanation.summary}</p>
                <div className="bullet-list">
                  {explanation.bullets.map((point) => (
                    <div key={point}>{point}</div>
                  ))}
                </div>
                <div className="engine-note-box">
                  {explanation.engine_notes.map((note) => (
                    <span key={note}>{note}</span>
                  ))}
                </div>
              </>
            ) : (
              <p className="side-summary">
                Click <strong>Why this?</strong> on any card to show transparent AI reasoning, trust interpretation, and extraction behavior notes.
              </p>
            )}
          </div>

          <div className="card side-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Student Success Graph</span>
                <h2>Career trajectory timeline</h2>
              </div>
            </div>

            <div className="timeline-list">
              {(bootstrap?.timeline ?? []).length === 0 ? (
                <div className="timeline-item">No actions yet. Start applying or verifying opportunities.</div>
              ) : (
                (bootstrap?.timeline ?? []).map((event) => (
                  <div className="timeline-item" key={event.id}>
                    <strong>{event.status}</strong>
                    <span>{event.note}</span>
                    <small>{event.created_at}</small>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card side-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">AI Assistant</span>
                <h2>Strategy copilot</h2>
              </div>
              <button className="secondary-button" onClick={() => setAssistantHistory([])}>
                Clear memory
              </button>
            </div>

            <div className="chip-grid">
              {[
                "What should I apply to first?",
                "Which deadlines are urgent?",
                "How should I use the community module better?",
                "Which universities are strongest in Kazakhstan?",
              ].map((prompt) => (
                <button className="chip-button" key={prompt} onClick={() => setAssistantQuestion(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>

            <label>
              Ask about strategy, fit, gaps, or next steps
              <textarea value={assistantQuestion} onChange={(event) => setAssistantQuestion(event.target.value)} />
            </label>

            <div className="inline-actions">
              <button className="primary-button" onClick={() => void askAssistant()}>
                Ask assistant
              </button>
            </div>

            <p className="side-summary">
              {assistantAnswer ||
                "The assistant uses your profile, trust layer, and top recommendations to suggest realistic next actions."}
            </p>

            <div className="assistant-thread">
              {assistantHistory.length === 0 ? (
                <div className="assistant-bubble assistant-assistant">
                  Start a conversation and the assistant will keep short-term memory of your recent questions.
                </div>
              ) : (
                assistantHistory.slice(-6).map((message) => (
                  <div
                    key={message.id}
                    className={`assistant-bubble ${message.role === "user" ? "assistant-user" : "assistant-assistant"}`}
                  >
                    {message.text}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card side-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Action Plan</span>
                <h2>Next 30 days</h2>
              </div>
            </div>

            <div className="bullet-list">
              <div>Complete profile to at least 80% for stronger targeting and cleaner ranking.</div>
              <div>Apply to one verified or community-verified opportunity and one stretch opportunity.</div>
              <div>Use personal notes on cards to track essays, portfolios, deadlines, and teammate needs.</div>
              <div>Join relevant community groups to strengthen peer accountability and team finding.</div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="insight-grid">
        <motion.div
          className="card architecture-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <div className="card-header">
            <div>
              <span className="eyebrow">Full Architecture</span>
              <h2>How the platform works end-to-end</h2>
            </div>
          </div>

          <div className="architecture-list">
            {(bootstrap?.architecture ?? []).map((item, index) => (
              <div className="architecture-step" key={item.layer}>
                <span>{index + 1}</span>
                <div>
                  <strong>{item.layer}</strong>
                  <p>{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="micro-grid">
            <div className="mini-panel">
              <strong>Trust summary</strong>
              <p>
                Verified cards are safest, community verified cards are strong secondary targets, and AI extracted
                cards should be checked before applying.
              </p>
            </div>
            <div className="mini-panel">
              <strong>Career lane</strong>
              <p>
                {profile.interests.includes("research")
                  ? "Research-forward profile detected. Prioritize labs, grants, and technical fellowships."
                  : "Builder-forward profile detected. Prioritize hackathons, internships, and competition tracks."}
              </p>
            </div>
            <div className="mini-panel">
              <strong>Regional equality mode</strong>
              <p>
                Kazakhstan opportunities and region-relevant cards get additional visibility to reduce opportunity gaps.
              </p>
            </div>
            <div className="mini-panel">
              <strong>Saved strategy</strong>
              <p>
                Keep 3-5 shortlisted cards, 1 urgent application, 1 verified backup, and 1 ambitious stretch target.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="insight-stack"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="card community-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Community Module</span>
                <h2>Real student collaboration</h2>
              </div>
            </div>

            <div className="community-list">
              {(bootstrap?.groups ?? []).map((group) => (
                <div className="community-item" key={group.id}>
                  <div>
                    <strong>{group.name}</strong>
                    <p>{group.focus}</p>
                  </div>
                  <div className="community-actions">
                    <span>{group.members} members</span>
                    <button className="secondary-button" onClick={() => toggleGroupMembership(group.id)}>
                      {joinedGroupIds.includes(group.id) ? "Leave" : "Join"}
                    </button>
                    <button
                      className="secondary-button"
                      onClick={() =>
                        setSelectedCommunityGroupId((current) =>
                          current === group.id ? "all" : group.id
                        )
                      }
                    >
                      {selectedCommunityGroupId === group.id ? "Viewing" : "Open feed"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="community-toolbar">
              <label>
                Community view
                <select
                  value={selectedCommunityGroupId}
                  onChange={(event) => setSelectedCommunityGroupId(event.target.value)}
                >
                  <option value="all">All groups</option>
                  {(bootstrap?.groups ?? []).map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="community-grid">
              <div className="community-column">
                <div className="mini-panel">
                  <strong>Create a post</strong>
                  <label>
                    Message
                    <textarea
                      value={communityPostText}
                      onChange={(event) => setCommunityPostText(event.target.value)}
                      placeholder="Introduce yourself, ask for help, share a deadline, or recruit teammates"
                    />
                  </label>
                  <label>
                    Tags
                    <input
                      value={communityPostTags}
                      onChange={(event) => setCommunityPostTags(event.target.value)}
                      placeholder="research, ai, team"
                    />
                  </label>
                  <div className="button-row">
                    <button className="primary-button" onClick={createCommunityPost}>
                      Publish post
                    </button>
                  </div>
                </div>

                <div className="post-list">
                  {visibleCommunityPosts.map((post) => {
                    const comments = communityComments.filter((comment) => comment.postId === post.id);
                    return (
                      <div className="post-card" key={post.id}>
                        <div className="post-header">
                          <strong>{post.author}</strong>
                          <span>{post.createdAt}</span>
                        </div>
                        <p>{post.content}</p>
                        <div className="tag-row">
                          {post.tags.map((tag) => (
                            <span className="tag" key={tag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div className="button-row">
                          <button className="secondary-button" onClick={() => likeCommunityPost(post.id)}>
                            Like {post.likes}
                          </button>
                          <button
                            className="secondary-button"
                            onClick={() => setCommentDrafts((current) => ({ ...current, [post.id]: `@${post.author} ` }))}
                          >
                            Reply
                          </button>
                        </div>
                        <label>
                          Comment
                          <textarea
                            value={commentDrafts[post.id] ?? ""}
                            onChange={(event) =>
                              setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))
                            }
                            placeholder="Leave a useful comment or offer help"
                          />
                        </label>
                        <div className="button-row">
                          <button className="primary-button" onClick={() => addCommunityComment(post.id)}>
                            Send comment
                          </button>
                        </div>
                        <div className="comment-list">
                          {comments.map((comment) => (
                            <div className="comment-card" key={comment.id}>
                              <strong>{comment.author}</strong>
                              <span>{comment.body}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="community-column">
                <div className="mini-panel">
                  <strong>Team finder</strong>
                  <label>
                    Team title
                    <input value={teamTitle} onChange={(event) => setTeamTitle(event.target.value)} />
                  </label>
                  <label>
                    Description
                    <textarea value={teamDescription} onChange={(event) => setTeamDescription(event.target.value)} />
                  </label>
                  <label>
                    Needed roles
                    <input value={teamRoles} onChange={(event) => setTeamRoles(event.target.value)} />
                  </label>
                  <div className="button-row">
                    <button className="primary-button" onClick={createTeamRequest}>
                      Publish team request
                    </button>
                  </div>
                </div>

                <div className="team-list">
                  {visibleTeamRequests.map((request) => (
                    <div className="team-card" key={request.id}>
                      <div className="post-header">
                        <strong>{request.title}</strong>
                        <span>{request.status}</span>
                      </div>
                      <p>{request.description}</p>
                      <div className="tag-row">
                        {request.neededRoles.map((role) => (
                          <span className="tag" key={role}>
                            {role}
                          </span>
                        ))}
                      </div>
                      <div className="button-row">
                        <button className="primary-button" onClick={() => expressInterest(request.id)}>
                          Interested {request.interestedCount}
                        </button>
                        <button className="secondary-button" onClick={() => toggleTeamStatus(request.id)}>
                          {request.status === "open" ? "Close" : "Reopen"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card map-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Kazakhstan University Map</span>
                <h2>Strong and weak university ecosystems</h2>
              </div>
              <label className="map-filter">
                Tier
                <select
                  value={selectedUniversityTier}
                  onChange={(event) =>
                    setSelectedUniversityTier(event.target.value as "all" | "strong" | "mid" | "weak")
                  }
                >
                  <option value="all">All</option>
                  <option value="strong">Strong</option>
                  <option value="mid">Mid</option>
                  <option value="weak">Weak</option>
                </select>
              </label>
            </div>

            <div className="kazakhstan-map">
              <svg className="map-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" aria-label="Kazakhstan map">
                <ellipse className="map-water map-water-caspian" cx="86" cy="312" rx="54" ry="96" />
                <ellipse className="map-water map-water-balkhash" cx="742" cy="344" rx="70" ry="30" />
                <path
                  className="map-shape"
                  d="M83 281L132 219L213 180L284 161L352 176L423 152L500 166L592 136L707 160L805 204L887 247L941 294L947 350L905 402L850 423L776 470L668 476L575 446L516 468L454 451L369 478L309 454L229 461L159 425L110 376L62 351L57 307Z"
                />
                <path
                  className="map-outline"
                  d="M83 281L132 219L213 180L284 161L352 176L423 152L500 166L592 136L707 160L805 204L887 247L941 294L947 350L905 402L850 423L776 470L668 476L575 446L516 468L454 451L369 478L309 454L229 461L159 425L110 376L62 351L57 307Z"
                />
              </svg>
              <div className="map-legend">
                <span className="legend-item legend-strong">Strong hub</span>
                <span className="legend-item legend-mid">Growing hub</span>
                <span className="legend-item legend-weak">Underserved hub</span>
              </div>
              {[
                { label: "Oral", x: 18, y: 23 },
                { label: "Atyrau", x: 21, y: 42 },
                { label: "Aktobe", x: 30, y: 44 },
                { label: "Astana", x: 57, y: 25 },
                { label: "Karaganda", x: 51, y: 40 },
                { label: "Almaty", x: 76, y: 76 },
                { label: "Shymkent", x: 67, y: 88 },
                { label: "Oskemen", x: 86, y: 45 },
              ].map((city) => (
                <span
                  key={city.label}
                  className="map-city-label"
                  style={{ left: `${city.x}%`, top: `${city.y}%` }}
                >
                  {city.label}
                </span>
              ))}
              {visibleUniversities.map((uni) => (
                <button
                  key={uni.id}
                  className={`map-node tier-${uni.tier} ${selectedUniversity?.id === uni.id ? "active" : ""}`}
                  style={{ left: `${uni.x}%`, top: `${uni.y}%` }}
                  onClick={() => {
                    setSelectedUniversityId(uni.id);
                    setAssistantQuestion(`How should I use ${uni.name} as a university ecosystem benchmark?`);
                  }}
                  title={`${uni.name} • ${uni.strength}/100`}
                >
                  <span className="map-node-dot" />
                  <span className="map-node-label">
                    <strong>{uni.shortName}</strong>
                    <small>{uni.strength}</small>
                  </span>
                </button>
              ))}
            </div>

            {selectedUniversity ? (
              <div className="map-summary-grid">
                <div className="mini-panel selected-university-card">
                  <strong>{selectedUniversity.name}</strong>
                  <p>
                    {selectedUniversity.city}, {selectedUniversity.region}. Strength score {selectedUniversity.strength}/100
                    with a {selectedUniversity.tier} ecosystem profile.
                  </p>
                  <div className="tag-row">
                    {selectedUniversity.focus.map((focus) => (
                      <span className="tag" key={focus}>
                        {focus}
                      </span>
                    ))}
                  </div>
                  <div className="button-row">
                    <button
                      className="primary-button"
                      onClick={() =>
                        setAssistantQuestion(
                          `Compare my profile with ${selectedUniversity.name} and tell me what I should improve.`
                        )
                      }
                    >
                      Ask AI about this university
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="micro-grid map-rank-grid">
              <div className="mini-panel">
                <strong>Strongest hubs</strong>
                <div className="rank-list">
                  {strongestUniversities.map((uni) => (
                    <div className="rank-item" key={uni.id}>
                      <span>{uni.name}</span>
                      <strong>{uni.strength}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mini-panel">
                <strong>Most underserved</strong>
                <div className="rank-list">
                  {weakestUniversities.map((uni) => (
                    <div className="rank-item" key={uni.id}>
                      <span>{uni.name}</span>
                      <strong>{uni.strength}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mini-panel">
                <strong>Coverage</strong>
                <p>
                  {universityNodes.length} university points across Kazakhstan with tiering, approximate ecosystem
                  strength, and regional visibility.
                </p>
              </div>
              <div className="mini-panel">
                <strong>How to use the map</strong>
                <p>
                  Click a point to inspect one ecosystem, then ask the assistant to explain how to reach stronger hubs
                  from your current profile.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
