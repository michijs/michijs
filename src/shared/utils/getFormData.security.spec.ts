import { describe, it, expect, afterEach } from "bun:test";
import { getFormData } from "./getFormData";

const createForm = (names: string[]) => {
  const form = document.createElement("form");
  for (const name of names) {
    const input = document.createElement("input");
    input.name = name;
    input.value = "yes";
    form.append(input);
  }
  return form;
};

const prototypes = [Object.prototype, Function.prototype];

describe("getFormData prototype pollution", () => {
  afterEach(() => {
    for (const prototype of prototypes)
      delete (prototype as Record<string, unknown>).polluted;
  });

  it.each([
    "__proto__.polluted",
    "a.__proto__.polluted",
    "constructor.prototype.polluted",
    "a.constructor.prototype.polluted",
    "prototype.polluted",
  ])("should not pollute prototypes with %p", (name) => {
    const result = getFormData(createForm([name, "safe"]));
    expect(Object.hasOwn(Object.prototype, "polluted")).toBe(false);
    expect(Object.hasOwn(Function.prototype, "polluted")).toBe(false);
    expect(result).toStrictEqual({ safe: "yes" });
  });

  it("should ignore a field named __proto__", () => {
    const result = getFormData(createForm(["__proto__", "safe"]));
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result).toStrictEqual({ safe: "yes" });
  });

  it("should return plain objects", () => {
    const result = getFormData<{ user: object }>(createForm(["user.name"]));
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(result.user)).toBe(Object.prototype);
  });

  it("should not reuse inherited properties as nested objects", () => {
    const result = getFormData(createForm(["toString.value"]));
    expect(result).toStrictEqual({ toString: { value: "yes" } });
    expect(typeof Object.prototype.toString).toBe("function");
  });

  it("should replace a value with an object when a nested key follows", () => {
    const result = getFormData(createForm(["user", "user.name"]));
    expect(result).toStrictEqual({ user: { name: "yes" } });
  });
});
