// One Line, One Excuse: The AI Runs Late — make.fun entry.
// The program below writes a single original excuse to /output/entry.txt.
// Bounty gate: UTF-8 text, 1-140 characters, exactly one line, not blank.
import * as fs from "node:fs";
import * as path from "node:path";

// The excuse, built from three spoken beats so each beat can be checked
// on its own. Beat one apologises for the lateness. Beat two names the
// failure: an AI hallucinating, which is a machine failure, not a human
// one. Beat three is the punch: the machine followed its own invention
// with total confidence, for an hour. No traffic, no alarm, no bus.
const APOLOGY = "Sorry I'm late — ";
const FAILURE = "I hallucinated a shortcut to work ";
const PUNCH = "and confidently followed it for an hour.";
const LINE = APOLOGY + FAILURE + PUNCH;

const MIN_CHARS = 1;
const MAX_CHARS = 140;

// Gate check: length in Unicode code points, single line, no blank,
// no trailing newline or space, no doubled space. Returns the counts
// the leaderboard uses for its exact-tie break (shorter in bytes wins).
function verifyGate(line: string): { chars: number; bytes: number } {
  const chars = [...line].length;
  const bytes = Buffer.byteLength(line, "utf8");
  const problems: string[] = [];
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    problems.push(`length ${chars} chars, must be ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.trim().length === 0) problems.push("line is blank");
  if (line.includes("\n") || line.includes("\r")) {
    problems.push("line spans more than one line");
  }
  if (line.endsWith("\n") || line.endsWith(" ")) {
    problems.push("line ends with a newline or a space");
  }
  if (line.includes("  ")) problems.push("line has a doubled space");
  if (problems.length > 0) {
    throw new Error(`gate failed: ${problems.join("; ")}`);
  }
  return { chars, bytes };
}

// Voice check: the excuse has to sound like an assistant talking its
// way out of lateness. It must open with the apology, name the AI
// failure out loud, and close on the machine's misplaced confidence —
// and it must never fall back to a human stock excuse.
function verifyAssistantVoice(line: string): void {
  const lower = line.toLowerCase();
  const problems: string[] = [];
  if (!lower.startsWith("sorry i'm late")) {
    problems.push("must open as an apology for being late");
  }
  if (!lower.includes("hallucinated")) {
    problems.push("must name the AI failure behind the excuse");
  }
  if (!lower.includes("confidently")) {
    problems.push("must end on the machine's misplaced confidence");
  }
  for (const stock of ["traffic", "alarm", "bus", "train", "overslept"]) {
    if (lower.includes(stock)) {
      problems.push(`uses a human stock excuse: ${stock}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`voice failed: ${problems.join("; ")}`);
  }
}

// Beat check: each spoken beat must be present and intact, the
// apology must hand over cleanly to the failure (trailing space), and
// the punch must close the line with a full stop — the joke has to land
// before the line ends, not trail off after it.
function verifyBeats(): void {
  const problems: string[] = [];
  for (const [name, beat] of [
    ["apology", APOLOGY],
    ["failure", FAILURE],
    ["punch", PUNCH],
  ] as const) {
    if (beat.trim().length === 0) problems.push(`${name} beat is empty`);
  }
  if (!APOLOGY.endsWith(" ") || !FAILURE.endsWith(" ")) {
    problems.push("beats do not hand over cleanly");
  }
  if (!PUNCH.endsWith(".")) problems.push("punch does not close the line");
  if (LINE.startsWith(" ")) problems.push("line starts with a space");
  if (LINE !== APOLOGY + FAILURE + PUNCH) {
    problems.push("assembled line differs from its beats");
  }
  if (problems.length > 0) {
    throw new Error(`beats failed: ${problems.join("; ")}`);
  }
}

verifyBeats();
verifyAssistantVoice(LINE);
const counts = verifyGate(LINE);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "entry.txt");
fs.writeFileSync(outPath, LINE, "utf8");

// Confirm what landed: read the file back as text and as raw bytes and
// demand an exact match with the line, then re-run the gate on the
// file's own contents, so no encoding slip can hide.
const backAsText = fs.readFileSync(outPath, "utf8");
if (backAsText !== LINE) {
  throw new Error("entry.txt on disk differs from the line");
}
const backAsBytes = fs.readFileSync(outPath);
if (backAsBytes.length !== counts.bytes) {
  throw new Error("entry.txt byte length differs from the line");
}
if (!backAsBytes.equals(Buffer.from(LINE, "utf8"))) {
  throw new Error("entry.txt bytes differ from the line");
}
verifyGate(backAsText);
console.log(
  `wrote entry.txt: ${counts.chars} characters, ${counts.bytes} bytes`,
);
