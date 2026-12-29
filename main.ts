// CSV field counter — make.fun "First to pass: CSV column count"
// Scanner (from RULES.txt, taken literally):
// - A line ends at LF (0x0A) only. Every line ends with LF, last one too.
// - '"' toggles inQuotes, EXCEPT '"' immediately followed by '"' while
//   inside quotes consumes both as one literal quote and leaves inQuotes on.
// - ',' while inQuotes is off ends the current field.
// - inQuotes resets at each LF. An empty line has 1 field.
// - Only ',' (0x2C) and '"' (0x22) are special. All other bytes — including
//   UTF-8 multi-byte sequences, BOM, NUL, VT/FF/U+0085/U+2028/U+2029 —
//   are ordinary. Processing as bytes is therefore exact: in UTF-8 no
//   multi-byte sequence contains 0x2C, 0x22 or 0x0A.
// - Single pass, O(n), no regex, no recursion, no per-line allocation,
//   output written once. Fast enough for 12 MB / 500k lines.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const files = readdirSync(inputDir).filter((f) => f.endsWith(".in"));
if (files.length !== 1) {
  throw new Error(`expected exactly one .in file in ${inputDir}, found ${files.length}`);
}
const inFile = files[0];
const id = basename(inFile, ".in");
const data = readFileSync(join(inputDir, inFile));

const COMMA = 44;
const QUOTE = 34;
const LF = 10;

const out = [];
let fields = 1;
let inQuotes = false;
let sawByteSinceLF = false;

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === LF) {
    out.push(String(fields));
    fields = 1;
    inQuotes = false;
    sawByteSinceLF = false;
  } else {
    sawByteSinceLF = true;
    if (b === QUOTE) {
      if (inQuotes && i + 1 < data.length && data[i + 1] === QUOTE) {
        i++; // doubled quote: consume both, flag stays on
      } else {
        inQuotes = !inQuotes;
      }
    } else if (b === COMMA && !inQuotes) {
      fields++;
    }
  }
}
// Spec guarantees a trailing LF, so this should not fire on valid input;
// keep it only so a file without a final LF still yields its last line.
if (sawByteSinceLF) {
  out.push(String(fields));
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, id + ".out"), out.join("\n") + "\n");
