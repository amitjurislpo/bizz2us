import { describe, expect, it } from "vitest";
import { buildStaffInvite } from "./staff-invite";

describe("buildStaffInvite", () => {
  it("has the login URL, the reset URL and the first-time line", () => {
    const { text } = buildStaffInvite({
      name: "Asha",
      baseUrl: "https://admin.example.com/",
    });
    expect(text).toContain("https://admin.example.com/login");
    expect(text).toContain("https://admin.example.com/forgot-password");
    expect(text).toContain("First time you have to reset the password");
    expect(text).toContain("email, password and OTP");
  });

  it("never contains a password", () => {
    const { text } = buildStaffInvite({ name: "A", baseUrl: "http://x" });
    expect(text.toLowerCase()).not.toContain("temporary password");
  });
});
