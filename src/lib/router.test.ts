import { describe, expect, it } from "vitest";
import { matchRoute } from "./router";

describe("route matching", () => {
  it("distinguishes stable content routes from player profiles and unknown paths", () => {
    expect(matchRoute("/")).toEqual({ name: "home" });
    expect(matchRoute("/vodic")).toEqual({ name: "guide" });
    expect(matchRoute("/privatnost/")).toEqual({ name: "privacy" });
    expect(matchRoute("/Fila")).toEqual({ name: "profile", username: "Fila", view: null });
    expect(matchRoute("/nested/path")).toEqual({ name: "not-found" });
    expect(matchRoute("/%E0%A4%A")).toEqual({ name: "not-found" });
  });

  it("reads the requested view from the query string", () => {
    expect(matchRoute("/Fila", "?pogled=ekonomija")).toEqual({
      name: "profile", username: "Fila", view: "ekonomija",
    });
    expect(matchRoute("/Fila", "pogled=napredak")).toEqual({
      name: "profile", username: "Fila", view: "napredak",
    });
  });

  it("treats an empty or unrelated query as no requested view", () => {
    expect(matchRoute("/Fila", "?other=1")).toEqual({ name: "profile", username: "Fila", view: null });
    expect(matchRoute("/Fila", "")).toEqual({ name: "profile", username: "Fila", view: null });
  });

  it("ignores the query string on non-profile routes", () => {
    expect(matchRoute("/vodic", "?pogled=ekonomija")).toEqual({ name: "guide" });
  });
});
