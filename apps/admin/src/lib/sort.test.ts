import { describe, expect, it } from "vitest";
import { parseSort, sortQuery, sortRows } from "./sort";

const keys = ["name", "created"] as const;
const fallback = { key: "created", dir: "desc" } as const;

describe("parseSort", () => {
  it("accepts only known columns", () => {
    expect(parseSort({ sort: "name", dir: "desc" }, keys, fallback)).toEqual({
      key: "name",
      dir: "desc",
      chosen: true,
    });
    const unknown = parseSort({ sort: "passwordHash" }, keys, fallback);
    expect(unknown).toEqual({ key: "created", dir: "desc", chosen: false });
    expect(sortQuery(unknown)).toEqual({ sort: "", dir: "" });
  });
});

describe("sortRows", () => {
  it("sorts numbers inside text and keeps empty values last", () => {
    const rows = ["item 10", "", "item 2"];
    const id = (row: string) => row;
    expect(sortRows(rows, id, "asc")).toEqual(["item 2", "item 10", ""]);
    expect(sortRows(rows, id, "desc")).toEqual(["item 10", "item 2", ""]);
  });
});
