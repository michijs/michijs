import { describe, it, expect, beforeEach } from "bun:test";
import { getFormData } from "./getFormData";

const createForm = (html: string) => {
  const form = document.createElement("form");
  form.innerHTML = html;
  document.body.append(form);
  return form;
};

describe("getFormData", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should return an empty object for an empty form", () => {
    expect(getFormData(createForm(""))).toStrictEqual({});
  });

  it("should read flat fields from a form element", () => {
    const form = createForm(`
      <input name="name" value="John" />
      <input name="age" value="42" />
    `);
    expect(getFormData(form)).toStrictEqual({ name: "John", age: "42" });
  });

  it("should read the form from an event target", () => {
    const form = createForm(`<input name="name" value="John" />`);
    expect(getFormData({ target: form })).toStrictEqual({ name: "John" });
  });

  it("should read the form from a submit event", () => {
    const form = createForm(`<input name="name" value="John" />`);
    let result: object | undefined;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      result = getFormData(event);
    });
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(result).toStrictEqual({ name: "John" });
  });

  it("should build nested objects from dotted names", () => {
    const form = createForm(`
      <input name="user.name" value="John" />
      <input name="user.address.city" value="Paris" />
      <input name="user.address.zip" value="75000" />
      <input name="active" value="yes" />
    `);
    expect(getFormData(form)).toStrictEqual({
      user: { name: "John", address: { city: "Paris", zip: "75000" } },
      active: "yes",
    });
  });

  it("should ignore unnamed and disabled fields", () => {
    const form = createForm(`
      <input value="unnamed" />
      <input name="disabled" value="x" disabled />
      <input name="enabled" value="y" />
    `);
    expect(getFormData(form)).toStrictEqual({ enabled: "y" });
  });

  it("should only include checked checkboxes and radios", () => {
    const form = createForm(`
      <input type="checkbox" name="checked" value="on" checked />
      <input type="checkbox" name="unchecked" value="on" />
      <input type="radio" name="color" value="red" />
      <input type="radio" name="color" value="blue" checked />
    `);
    expect(getFormData(form)).toStrictEqual({
      checked: "on",
      color: "blue",
    });
  });

  it("should keep the last value when a name is repeated", () => {
    const form = createForm(`
      <input name="tag" value="a" />
      <input name="tag" value="b" />
    `);
    expect(getFormData(form)).toStrictEqual({ tag: "b" });
  });

  it("should read select and textarea values", () => {
    const form = createForm(`
      <select name="fruit">
        <option value="apple">Apple</option>
        <option value="pear" selected>Pear</option>
      </select>
      <textarea name="notes">Hello</textarea>
    `);
    expect(getFormData(form)).toStrictEqual({
      fruit: "pear",
      notes: "Hello",
    });
  });
});
