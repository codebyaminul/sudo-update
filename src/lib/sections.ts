import type { PostCategory } from "@prisma/client";

export interface Section {
  slug: string;
  label: string;
  category: PostCategory;
  blurb: string;
}

/** Order here is the order of the section menu. */
export const SECTIONS: Section[] = [
  { slug: "world", label: "World", category: "GLOBAL_NEWS", blurb: "International news from every region, compared side by side." },
  { slug: "ai", label: "AI", category: "AI", blurb: "Artificial intelligence: models, labs, policy and research." },
  { slug: "tech", label: "Tech", category: "TECH", blurb: "Technology companies, gadgets, chips, software and the internet." },
  { slug: "markets", label: "Markets", category: "MARKETS", blurb: "Stocks, currencies, crypto, central banks and earnings. News only, never investment advice." },
  { slug: "business", label: "Business", category: "BUSINESS", blurb: "Companies, trade and the global economy." },
  { slug: "science", label: "Science", category: "SCIENCE", blurb: "Space, physics, biology and new research." },
  { slug: "climate", label: "Climate", category: "CLIMATE", blurb: "Climate change, energy and the environment." },
  { slug: "health", label: "Health", category: "HEALTH", blurb: "Public health, medicine and disease outbreaks." },
  { slug: "cyber", label: "Cyber", category: "CYBERSECURITY", blurb: "Hacks, data breaches, vulnerabilities and online security." },
];

export const sectionBySlug = (slug: string) => SECTIONS.find((s) => s.slug === slug);
export const sectionByCategory = (c: PostCategory) => SECTIONS.find((s) => s.category === c);
