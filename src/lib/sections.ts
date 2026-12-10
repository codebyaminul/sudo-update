import type { PostCategory } from "@prisma/client";

export interface Section {
  slug: string;
  label: string;
  /** Shorter name for the menu bar, if the label is long. */
  navLabel?: string;
  category: PostCategory;
  blurb: string;
}

/** The four desks the site covers. Order here is the order of the section menu. */
export const SECTIONS: Section[] = [
  { slug: "ai", label: "AI", category: "AI", blurb: "New models, AI labs, tools, research and policy." },
  { slug: "cyber", label: "Cyber & hacking", navLabel: "Cyber", category: "CYBERSECURITY", blurb: "Hacks, data breaches, ransomware, vulnerabilities, exploits and security advisories." },
  { slug: "tech", label: "Tech", category: "TECH", blurb: "Software, chips, devices, developer tools and the companies behind them." },
  { slug: "markets", label: "Markets", category: "MARKETS", blurb: "Stocks, tech earnings, crypto and central banks. News only, never investment advice." },
]

export const sectionBySlug = (slug: string) => SECTIONS.find((s) => s.slug === slug);
export const sectionByCategory = (c: PostCategory) => SECTIONS.find((s) => s.category === c);
