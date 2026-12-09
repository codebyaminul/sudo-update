// LOCAL TESTING ONLY: inserts a few fictional news items so the pipeline can
// be exercised without internet access.  Run:
//   npx tsx pipeline/dev/fixtures.ts && LLM_MOCK=1 npx tsx pipeline/run.ts cluster ...
import { db } from "../lib/db";
import { syncSources } from "../steps/ingest";
import { tokenize } from "../lib/text";

const now = Date.now();
const ITEMS: [string, string, string, string][] = [
  ["BBC World", "Example Lab releases open AI model Nova-7 with 70 billion parameters", "https://example.com/bbc/nova-7", "The fictional Example Lab said on Tuesday that Nova-7 has 70 billion parameters and is free for research. The company said 12 universities tested it."],
  ["Al Jazeera", "Example Lab's Nova-7 open AI model draws praise and concern", "https://example.com/aj/nova-7", "Researchers in Doha welcomed the Nova-7 release, while privacy groups raised concerns. Example Lab said the model was trained on 15 trillion tokens."],
  ["The Hindu International", "Indian startups weigh Example Lab Nova-7 open AI model", "https://example.com/hindu/nova-7", "Bengaluru founders said Nova-7 could cut costs. \"This changes the economics for small teams,\" said founder Asha Rao."],
  ["DW", "Europe regulators review Example Lab Nova-7 AI model release", "https://example.com/dw/nova-7", "EU officials said they would review whether the Nova-7 release follows the AI Act. A spokesperson said the review takes 30 days."],
  ["CNA", "Fictional river city opens 40 km driverless tram line", "https://example.com/cna/tram", "The test city opened a 40 km driverless tram line on Monday. Officials said 80000 riders are expected daily."],
  ["The Straits Times World", "Driverless tram line opens in fictional river city", "https://example.com/st/tram", "The 40 km line has 22 stations, the transport authority said."],
  ["CNBC Markets", "Fictional Exampleco shares jump 8% after record quarterly earnings", "https://example.com/cnbc/exampleco", "Exampleco shares rose 8% on Wednesday after the fictional company reported revenue of US$12 billion. Investors cheered the earnings beat."],
  ["Nikkei Asia", "Exampleco shares surge in Tokyo after record earnings", "https://example.com/nikkei/exampleco", "Exampleco shares gained 7% in Tokyo trading. The company said quarterly earnings were a record."],
  ["Economic Times Markets", "Indian investors pile into Exampleco shares after earnings beat", "https://example.com/et/exampleco", "Indian funds raised their Exampleco stakes, an analyst said. The shares rose 8% after earnings."],
  ["Nature", "Fictional study finds coral reefs recovering in test lagoon", "https://example.com/nature/coral", "Scientists reported coral cover rose to 34 percent in the test lagoon over 5 years."],
];

async function main() {
  await syncSources();
  const sources = await db.source.findMany();
  let i = 0;
  for (const [name, title, url, snippet] of ITEMS) {
    const source = sources.find((s) => s.name === name)!;
    await db.rawItem.upsert({
      where: { url },
      update: {},
      create: {
        sourceId: source.id,
        url,
        title,
        snippet,
        publishedAt: new Date(now - (i++ * 20 + 10) * 60_000),
        region: source.region,
        tokens: tokenize(title),
      },
    });
  }
  console.log(`inserted ${ITEMS.length} fixture items`);
}

main().finally(() => db.$disconnect());
