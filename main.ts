// JSON Cleanup Sprint: the entry text is a small Node.js program.
// It keeps the first record for each id and sorts ids numerically,
// so the code below is written to be read, not golfed.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const program = `// Keep the first record for each id, then sort ids numerically.
import { readFileSync } from "node:fs";

const records = JSON.parse(readFileSync(0, "utf8"));
const firstById = new Map();

for (const record of records) {
  // First wins: a later duplicate, whatever data it carries, is
  // dropped, and the surviving record keeps every field untouched.
  if (!firstById.has(record.id)) firstById.set(record.id, record);
}

// Compare ids, never subtract them: subtracting two large safe
// integers can leave the safe range, while < and > stay exact, so
// negatives and huge ids order as numbers, not as strings.
const sorted = [...firstById.values()].sort((a, b) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
);

process.stdout.write(JSON.stringify(sorted));
`;

// Audit the entry text against the gate and the judge's brief
// before anything is written: a text outside 1-1000 characters is
// invalid, and a program missing a load-bearing mechanism (the
// first-wins guard, the exact comparator, stdin in, stdout out)
// should fail here, loudly, rather than before the judge.
function audit(text: string): void {
  if (text.length < 1 || text.length > 1000) {
    throw new Error(`gate is 1-1000 characters, got ${text.length}`);
  }
  if (!text.trim()) throw new Error("entry is only white space");
  const mechanisms: Array<[string, string]> = [
    ["readFileSync(0", "reads the JSON array from stdin"],
    ["firstById.has(record.id)", "first record per id wins"],
    ["a.id < b.id ? -1 : a.id > b.id ? 1 : 0", "exact numeric order"],
    ["JSON.stringify(sorted)", "writes exactly the resulting array"],
  ];
  for (const [needle, meaning] of mechanisms) {
    if (!text.includes(needle)) {
      throw new Error(`missing mechanism (${meaning}): ${needle}`);
    }
  }
  if (text.includes("console.log")) {
    throw new Error("stdout noise would break output discipline");
  }
  if (/a\.id\s*-\s*b\.id/.test(text)) {
    throw new Error("subtraction comparator can leave the safe range");
  }
}

function main(): void {
  audit(program);
  const outDir =
    process.env.MAKEFUN_OUTPUT_DIR || process.env.ENTRY_OUT || process.cwd();
  try {
    mkdirSync(outDir, { recursive: true });
  } catch {
    // The grader may hand over a directory that already exists.
  }
  const target = join(outDir, "entry.txt");
  writeFileSync(target, program, "utf8");
  try {
    chmodSync(target, 0o644);
  } catch {
    // A filesystem that refuses chmod still kept the write.
  }
  const readBack = readFileSync(target, "utf8");
  if (readBack !== program) throw new Error("entry changed on disk");
  console.log(`program filed (${program.length}/1000 characters)`);
}

main();
