/**
 * Whether Enter at the console prompt runs the input or opens a new line,
 * decided the way IPython's terminal does it: at once, on the text alone.
 */

/** One level of Python indentation. */
const INDENT = "    ";

const OPENERS = new Set(["(", "[", "{"]);
const CLOSERS = new Set([")", "]", "}"]);

/** What the code leaves open at its end. */
interface OpenState {
  /** Bracket depth; below zero counts as zero (Python reports the error). */
  readonly depth: number;
  readonly inTripleString: boolean;
  /** The last line ends in a backslash continuation. */
  readonly backslash: boolean;
}

function scan(code: string): OpenState {
  let depth = 0;
  let quote: string | null = null; // `'`, `"`, `'''` or `"""`
  let backslash = false;
  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    if (quote !== null) {
      if (char === "\\") {
        i += 1;
        continue;
      }
      if (code.startsWith(quote, i)) {
        i += quote.length - 1;
        quote = null;
      } else if (char === "\n" && quote.length === 1) {
        quote = null; // an unterminated one-line string: Python reports it
      }
      continue;
    }
    if (char === "#") {
      while (i + 1 < code.length && code[i + 1] !== "\n") i += 1;
    } else if (char === "'" || char === '"') {
      quote = code.startsWith(char.repeat(3), i) ? char.repeat(3) : char;
      i += quote.length - 1;
    } else if (OPENERS.has(char)) {
      depth += 1;
    } else if (CLOSERS.has(char)) {
      depth = Math.max(0, depth - 1);
    }
    backslash = char === "\\" ? true : char === "\n" ? false : backslash && /\s/.test(char);
  }
  return { depth, inTripleString: quote !== null && quote.length === 3, backslash };
}

const indentOf = (line: string) => /^[ \t]*/.exec(line)?.[0] ?? "";

/** The line without its comment; good enough to see a trailing `:`. */
const codeOf = (line: string) => line.replace(/#.*$/, "").trimEnd();

/**
 * The indentation of the next line when `code` is incomplete, or null when
 * Enter should run it.
 */
export function continuation(code: string): string | null {
  const lines = code.split("\n");
  const last = lines[lines.length - 1];
  const state = scan(code);
  if (state.inTripleString || state.depth > 0 || state.backslash) return indentOf(last);
  const lastCode = codeOf(last);
  if (lastCode.endsWith(":")) return indentOf(last) + INDENT;
  if (lastCode.trimStart().startsWith("@")) return indentOf(last);
  // A block ends with an empty line, so the body can go on after a dedent.
  const hasBlock = lines.some((line) => codeOf(line).endsWith(":"));
  if (hasBlock && last.trim().length > 0) return indentOf(last);
  return null;
}
