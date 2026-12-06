// "The Broken Floor" — Call the Bitcoin number
// Writes one Bitcoin price call for 00:00 UTC on 8 December 2026 plus one
// sentence of reasoning into $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output/entry.txt). Node 22 stdlib only. No network, no reads
// outside this repository.
//
// Facts the call rests on (verified 6 Dec ~00:49 UTC, before writing):
//   BTC ~$43,300 (Binance $43,358.50; Coinbase $43,297.25), -3.15% in 24h.
//   Close 5 Dec $45,028.17; close 4 Dec $45,500; low 4 Dec $42,000.
//   Drivers: AI-encryption fear, fall below $50,000, "death cross" talk
//   (Barron's 5 Dec), weakening ETF flows. Support $45,000 already broken;
//   the next real level is the $42,000 low of 4 December.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The call. One number, one sentence, one causal chain: the break below
// $45,000 support turned the $42,000 low of 4 December into the next
// target, and stop-loss selling plus weakening ETF flows are what carry
// price down to retest it. The move is -2.8% from ~$43,300 — the same
// order as the -3.15% slide that already happened, so the reason supports
// the size instead of overshooting it.
const ENTRY =
  "Bitcoin will trade at $42,100 at 00:00 UTC on 8 December 2026, because the break below $45,000 support after a 3.15% slide has triggered stop-loss selling and weakening ETF flows that drive price down to retest the $42,000 low printed on 4 December.";

// Candidates judged locally, pairwise, in the order of the judge's brief:
// (1) definite number for 00:00 UTC 8 Dec 2026 + one sentence of reason,
// (2) driver named and causal, (3) specific enough to be checked,
// (4) reason supports the size of the move, (5) clear in one pass.
const VARIANTS = [
  {
    text: ENTRY,
    verdict: "WINNER",
    why: "Names the moment, the number and a causal chain (support break -> stop-loss selling + weakening ETF flows -> retest of the $42,000 low); three checkable figures ($45,000, 3.15%, $42,000, 4 December) and a -2.8% move the driver actually supports.",
  },
  {
    text: "Bitcoin will trade at $44,500 at 00:00 UTC on 8 December 2026, because dip buyers step in at the $42,000 low and short covering lifts price back toward $44,500.",
    verdict: "REJECTED",
    why: "No catalyst is named for a bounce — weakening ETF flows argue against dip buying, and a +2.8% rebound needs a buyer the sentence never produces; the reason fights the direction it claims.",
  },
  {
    text: "Bitcoin will trade at $40,800 at 00:00 UTC on 8 December 2026, because death-cross talk and fear that AI breaks encryption trigger panic selling that smashes through $42,000 toward $40,800.",
    verdict: "REJECTED",
    why: "Fear alone does not size a -5.8% move in ~36 hours — no forced selling, liquidation or flow figure is given, so the reason undershoots the number it claims to support.",
  },
  {
    text: "Bitcoin will trade at $43,300 at 00:00 UTC on 8 December 2026, because buyers and sellers wait for the next ETF flow print and price holds near where it already sits.",
    verdict: "REJECTED",
    why: "No driver and no causal chain — a hedged generality that could be written about any day; it also ignores the broken $45,000 support and the -3.15% momentum already in motion.",
  },
];

const MIN_LEN = 1;
const MAX_LEN = 280;
const MOMENT = "00:00 UTC on 8 December 2026";

function failures(text) {
  const problems = [];
  if (text.length < MIN_LEN) problems.push("empty: shorter than 1 character");
  if (text.length > MAX_LEN) {
    problems.push(`too long: ${text.length} characters, cap is ${MAX_LEN}`);
  }
  if (text.trim().length === 0) problems.push("whitespace only");
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("more than one line");
  }
  const stops = [...text.matchAll(/[.!?](?=\s+[A-Z]|$)/g)].length;
  if (stops !== 1) {
    problems.push(`expected exactly one sentence, found ${stops} sentence marks`);
  }
  if (!/\$\d[\d,]*/.test(text)) {
    problems.push("no definite price number in the call");
  }
  if (!text.includes(MOMENT)) {
    problems.push(`does not name the moment (${MOMENT})`);
  }
  if (!/because/i.test(text)) {
    problems.push("no reasoning sentence (no 'because')");
  }
  return problems;
}

// Guard against the losing moves the winner learnings flag: a call with no
// named driver (a feeling or slogan instead of a causal chain), and a line
// that ends on a negation and leaves the claim deflating.
const DRIVER_WORDS = [
  "support",
  "etf",
  "stop-loss",
  "flows",
  "selling",
  "death cross",
  "liquidation",
  "buyers",
];

const NEGATION_ENDINGS = ["never", "not", "no", "anymore", "nothing"];

function clicheFailures(text) {
  const problems = [];
  const lower = text.toLowerCase();
  if (!DRIVER_WORDS.some((w) => lower.includes(w))) {
    problems.push("no named driver: the reason is a feeling, not a causal chain");
  }
  const lastWord = (text.match(/[A-Za-z]+[.!?]?$/) || [""])[0]
    .replace(/[.!?]$/, "")
    .toLowerCase();
  if (NEGATION_ENDINGS.includes(lastWord)) {
    problems.push(`ends on a negation ("${lastWord}"); end on a concrete level or noun`);
  }
  return problems;
}

// Fit check (revision 1, written from scratch): the judge's criterion 4
// is whether the reason supports the SIZE of the move, so measure it.
// Anchor is the verified price when the call was written (~$43,300 on
// 6 Dec ~00:49 UTC). A call must imply a real move (over 0.5%, not noise)
// but not a fantasy one (under 10% in ~36 hours without liquidation
// evidence), and the reason must name at least one checkable level
// besides the call number itself — otherwise the move is unanchored.
const ANCHOR_PRICE = 43300;

function calledNumber(text) {
  const m = text.match(/\$([\d,]+(?:\.\d+)?)/);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

function fitCheck(text) {
  const problems = [];
  const num = calledNumber(text);
  if (num === null) {
    problems.push("fit: no price number to measure");
    return { problems, movePct: null, extraLevels: 0 };
  }
  const movePct = ((num - ANCHOR_PRICE) / ANCHOR_PRICE) * 100;
  if (Math.abs(movePct) < 0.5) {
    problems.push(`fit: implied move ${movePct.toFixed(2)}% is noise, not a call`);
  }
  if (Math.abs(movePct) > 10) {
    problems.push(`fit: implied move ${movePct.toFixed(2)}% needs liquidation evidence the reason does not give`);
  }
  const dollarFigures = [...text.matchAll(/\$([\d,]+(?:\.\d+)?)/g)].map((m) =>
    Number(m[1].replace(/,/g, "")),
  );
  const extraLevels = dollarFigures.filter((v) => v !== num).length;
  if (extraLevels < 1) {
    problems.push("fit: reason names no checkable level besides the call number");
  }
  return { problems, movePct, extraLevels };
}

function audit() {
  console.log("Local pairwise audit — judge criteria in order:");
  console.log("1. definite number for 00:00 UTC 8 Dec 2026 + one sentence of reason");
  console.log("2. driver named and causal, not a feeling or slogan");
  console.log("3. specific enough to be checked (levels, percentages, flows)");
  console.log("4. reason supports the size and direction of the move");
  console.log("5. clear in one pass");
  console.log("");
  for (const v of VARIANTS) {
    const gate = [...failures(v.text), ...clicheFailures(v.text)];
    const fit = fitCheck(v.text);
    console.log(`[${v.verdict}] (${v.text.length} chars) ${v.text}`);
    console.log(`  ${v.why}`);
    console.log(
      `  fit: implied move ${fit.movePct === null ? "n/a" : fit.movePct.toFixed(2) + "%"} from $${ANCHOR_PRICE.toLocaleString("en-US")}, ${fit.extraLevels} extra checkable level(s)`,
    );
    if (gate.length > 0) console.log(`  gate: ${gate.join("; ")}`);
    if (fit.problems.length > 0) console.log(`  fit: ${fit.problems.join("; ")}`);
    console.log("");
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Usage: node main.ts [--audit]");
    console.log("  Writes one call to $MAKEFUN_OUTPUT_DIR/entry.txt");
    console.log("  (default /output/entry.txt). --audit prints the local");
    console.log("  variant judging instead of writing the entry.");
    return;
  }
  if (args.includes("--audit")) {
    audit();
    return;
  }

  const problems = [
    ...failures(ENTRY),
    ...clicheFailures(ENTRY),
    ...fitCheck(ENTRY).problems,
  ];
  if (problems.length > 0) {
    console.error(`ENTRY failed validation: ${problems.join("; ")}`);
    process.exit(1);
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  // No trailing newline: the gate counts characters, and the file must be
  // exactly the one call, byte for byte.
  writeFileSync(outPath, ENTRY, "utf8");

  const back = readFileSync(outPath, "utf8");
  if (back !== ENTRY) {
    console.error("read-back mismatch: entry.txt does not match ENTRY");
    process.exit(1);
  }
  console.log(`wrote ${outPath} (${ENTRY.length} chars, 1 line, no trailing newline)`);
  console.log(ENTRY);
}

main();
