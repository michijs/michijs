import { describe, it, expect } from "bun:test";
import type { MichiAttributes } from "../types";
import type { ObservablePort } from "#ports";

type VideoProps = NonNullable<MichiAttributes<HTMLVideoElement>["_"]>;

describe("MichiAttributes '_' property typing", () => {
  it("accepts plain values and observables", () => {
    const plain: VideoProps = { muted: true, playsInline: true };
    const observable = (muted: ObservablePort<boolean>): VideoProps => ({
      muted,
    });
    const nullish: VideoProps = { muted: null, playsInline: undefined };
    // @ts-expect-error wrong plain value type is rejected
    const wrong: VideoProps = { muted: "yes" };
    expect([plain, nullish, wrong].length).toBe(3);
    expect(typeof observable).toBe("function");
  });
});
