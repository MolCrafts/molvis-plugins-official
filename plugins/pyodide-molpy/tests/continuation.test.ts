import { describe, expect, it } from "@rstest/core";

import { continuation } from "../src/continuation";

describe("continuation", () => {
  it("runs a complete statement", () => {
    expect(continuation("1 + 1")).toBeNull();
    expect(continuation("d = {'a': 1}")).toBeNull();
    expect(continuation("x = s[1:]")).toBeNull();
    expect(continuation("print('a:')")).toBeNull();
  });

  it("opens an indented line after a block header", () => {
    expect(continuation("for i in range(3):")).toBe("    ");
    expect(continuation("def f(x):  # a comment")).toBe("    ");
    expect(continuation("for i in range(3):\n    if i:")).toBe("        ");
  });

  it("keeps a block open until an empty line", () => {
    expect(continuation("for i in range(3):\n    print(i)")).toBe("    ");
    expect(continuation("for i in range(3):\n    print(i)\n")).toBeNull();
    expect(continuation("for i in range(3):\n    print(i)\n    ")).toBeNull();
  });

  it("continues inside open brackets, triple-quoted strings and after a backslash", () => {
    expect(continuation("f(1,")).toBe("");
    expect(continuation("x = [\n    1,")).toBe("    ");
    expect(continuation('s = """first')).toBe("");
    expect(continuation("x = 1 + \\")).toBe("");
    expect(continuation('s = """a\nb"""')).toBeNull();
  });

  it("is not fooled by brackets, quotes or colons in strings and comments", () => {
    expect(continuation("print('(')")).toBeNull();
    expect(continuation('print("[\\"")')).toBeNull();
    expect(continuation("x = 1  # (open")).toBeNull();
    expect(continuation("x = '''a'''  # trailing:")).toBeNull();
  });

  it("waits for the function after a decorator", () => {
    expect(continuation("@functools.cache")).toBe("");
  });
});
