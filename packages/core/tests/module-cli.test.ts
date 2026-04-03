import { describe, expect, test } from "vitest";

import { parseModuleCliArgs } from "../src/plugin-loader/cli";

describe("parseModuleCliArgs", () => {
  test("parses the list command without a module id", () => {
    expect(parseModuleCliArgs(["list"])).toEqual({
      action: "list",
      moduleId: null
    });
  });

  test("parses add and remove commands with a module id", () => {
    expect(parseModuleCliArgs(["add", "accounting"])).toEqual({
      action: "add",
      moduleId: "accounting"
    });
    expect(parseModuleCliArgs(["remove", "crm"])).toEqual({
      action: "remove",
      moduleId: "crm"
    });
  });

  test("rejects unknown commands and missing module ids", () => {
    expect(() => parseModuleCliArgs(["enable", "accounting"])).toThrow(
      "Usage: module-cli.ts <list|add|remove> [module-id]"
    );
    expect(() => parseModuleCliArgs(["add"])).toThrow(
      "Usage: module-cli.ts <list|add|remove> [module-id]"
    );
  });
});
