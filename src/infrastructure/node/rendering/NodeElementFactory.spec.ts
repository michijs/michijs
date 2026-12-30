import { describe, it, expect } from "bun:test";
import { NodeElementFactory } from "./NodeElementFactory";

const factory = new NodeElementFactory();

const render = (jsxTag: string, attrs: Record<string, unknown>) =>
  factory.create<string>({ jsxTag, attrs });

describe("NodeElementFactory attribute names", () => {
  it("should serialize valid attribute names", () => {
    expect(
      render("div", {
        id: "a",
        "data-user-id": "1",
        "aria-label": "b",
        "xml:lang": "en",
        "@click": "c",
        hidden: true,
      }),
    ).toBe(
      '<div id="a" data-user-id="1" aria-label="b" xml:lang="en" @click="c" hidden></div>',
    );
  });

  it.each([
    "x onmouseover=alert(1) y",
    "x\tonmouseover",
    "x\nonmouseover",
    'x"onmouseover',
    "x'onmouseover",
    "x>onmouseover",
    "x/onmouseover",
    "x=onmouseover",
    "x\u0000y",
    "x\u0085y",
    "x\u00a0y",
    "",
  ])("should skip the invalid attribute name %p", (name) => {
    expect(render("div", { [name]: "z", id: "a" })).toBe('<div id="a"></div>');
  });

  it("should skip invalid boolean attribute names", () => {
    expect(render("input", { "x onfocus=alert(1) autofocus": true })).toBe(
      "<input>",
    );
  });

  it("should skip invalid event attribute names", () => {
    expect(render("div", { "x onclick": () => 1 })).toBe("<div></div>");
  });

  it("should keep escaping attribute values", () => {
    expect(render("div", { title: '"><script>' })).toBe(
      '<div title="&quot;&gt;&lt;script&gt;"></div>',
    );
  });
});
