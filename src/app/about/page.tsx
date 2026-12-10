import React from "react";
import Link from "next/link";

export const metadata = {
  title: "About & editorial policy // sudo update",
  description: "How Sudo Update collects, writes, checks and corrects its news, and how AI is used.",
};

const sections: { title: string; body: React.ReactNode }[] = [
  {
    title: "What Sudo Update is",
    body: (
      <>
        A fast news site for people into technology, covering four desks: <strong>AI</strong> (new models and what the
        labs are shipping), <strong>cybersecurity and hacking</strong> (breaches, ransomware, exploits and advisories),
        <strong>tech</strong> (software, chips and devices) and <strong>markets</strong> (stocks, earnings and crypto).
        Every 30 minutes we read about 65 specialist sources, group reports about the same event and publish one clear,
        cited summary.
      </>
    ),
  },
  {
    title: "Why stories disappear",
    body: (
      <>
        Sudo Update only shows what is happening now. Every article, comment and headline is deleted automatically
        3 days after it was published, and its link stops working. Save or share the original sources if you need to
        keep something.
      </>
    ),
  },
  {
    title: "How articles are written",
    body: (
      <>
        Articles marked <em>Sudo Update AI Desk</em> are written by an AI model using <strong>only</strong> the source
        reports listed at the bottom of each article. The model is instructed not to add outside facts, opinions or
        predictions. Every factual sentence carries a numbered citation that links to the original report.
      </>
    ),
  },
  {
    title: "How articles are checked",
    body: (
      <>
        Before publishing, software checks that every number, name and quotation in the article appears in the source
        reports. Quotes that cannot be matched word for word are removed. Each article receives a confidence score.
        Low-confidence articles and stories about deaths, conflict, elections or health are held for human review.
        Stories reported by only one outlet are labelled <em>Unconfirmed · single source</em>.
      </>
    ),
  },
  {
    title: "Corrections",
    body: (
      <>
        If you find an error, leave a note in the comments under the article. Corrections are made in the article and
        recorded in its timeline. Articles are also updated automatically as more outlets report.
      </>
    ),
  },
  {
    title: "Sources and copyright",
    body: (
      <>
        We summarise in our own words and always link to the original reporting, so readers can go to the source. We do
        not republish full articles or news photographs. The full list of sources and their health is public on the{" "}
        <Link href="/status" className="underline">status page</Link>. Publishers who prefer not to
        be included can ask to be removed.
      </>
    ),
  },
  {
    title: "Independence",
    body: (
      <>
        Sudo Update is an independent project. Ranking is based on how many independent outlets, from how many regions,
        report a story, not on who pays. Any future sponsorship will be clearly labelled and kept separate from the news.
      </>
    ),
  },
  {
    title: "Community dispatches",
    body: (
      <>
        Articles by named users are community submissions, reviewed by moderators before they appear. They are not
        written by the AI Desk.
      </>
    ),
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-main)]">
          About Sudo Update &amp; our editorial policy
        </h1>
      </header>
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="mb-2 text-xl font-semibold text-[var(--text-main)]">{s.title}</h2>
          <p className="reading">{s.body}</p>
        </section>
      ))}
    </div>
  );
}