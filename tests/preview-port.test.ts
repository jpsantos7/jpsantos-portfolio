import { describe, expect, it } from "vitest";
import { previewPort, previewUrl } from "../scripts/preview-port.mjs";

describe("previewPort", () => {
  it("defaults to 4321", () => {
    expect(previewPort({})).toBe(4321);
    expect(previewPort({ PREVIEW_PORT: "" })).toBe(4321);
  });

  it("reads PREVIEW_PORT", () => {
    expect(previewPort({ PREVIEW_PORT: "4399" })).toBe(4399);
  });

  it("throws on a value that is not a port number", () => {
    for (const bad of ["abc", "43x1", "0", "70000", "4321.5", "-1"]) {
      expect(() => previewPort({ PREVIEW_PORT: bad })).toThrow(
        "PREVIEW_PORT must be a whole number from 1 to 65535",
      );
    }
  });
});

describe("previewUrl", () => {
  it("builds the localhost origin from the port", () => {
    expect(previewUrl({ PREVIEW_PORT: "4399" })).toBe("http://localhost:4399");
  });
});

describe("contactPorts", () => {
  it("sits at fixed offsets from the preview port", async () => {
    const { contactPorts } = await import("../scripts/preview-port.mjs");
    expect(contactPorts({ PREVIEW_PORT: "4331" })).toEqual({
      dev: 4431,
      stub: 4531,
    });
  });
  it("throws when the offsets would pass 65535", async () => {
    const { contactPorts } = await import("../scripts/preview-port.mjs");
    expect(() => contactPorts({ PREVIEW_PORT: "65400" })).toThrow("+200");
  });
});
