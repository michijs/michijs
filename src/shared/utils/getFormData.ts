const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

type FormDataObject = Record<string, unknown>;

const getChild = (obj: FormDataObject, part: string): FormDataObject => {
  const child = Object.hasOwn(obj, part) ? obj[part] : undefined;
  if (typeof child === "object" && child !== null)
    return child as FormDataObject;
  const newChild: FormDataObject = {};
  obj[part] = newChild;
  return newChild;
};

export const getFormData = <T extends object>(
  formOrEvent: { target: EventTarget | null } | HTMLFormElement,
): T => {
  const form = (
    "target" in formOrEvent && !(formOrEvent instanceof HTMLFormElement)
      ? formOrEvent.target
      : formOrEvent
  ) as HTMLFormElement;
  const result: FormDataObject = {};

  for (const [key, value] of new FormData(form)) {
    const parts = key.split(".");
    if (parts.some((part) => UNSAFE_KEYS.has(part))) continue;
    const last = parts.pop() as string;
    const parent = parts.reduce(getChild, result);
    parent[last] = value;
  }

  return result as T;
};
