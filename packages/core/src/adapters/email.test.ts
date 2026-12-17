import { describe, expect, it, vi } from "vitest";
import {
  ConsoleEmailAdapter,
  configuredEmailAdapter,
  SmtpEmailAdapter,
  ResendEmailAdapter,
  type EmailMessage,
} from "./email.js";

const message: EmailMessage = {
  to: "founder@example.com",
  subject: "Order update",
  text: "Your order has been updated.",
};

describe("email adapters", () => {
  it("labels console output as logged, not delivered", async () => {
    const log = vi.fn();
    const result = await new ConsoleEmailAdapter(log).send(message);

    expect(log).toHaveBeenCalledWith(message);
    expect(result.id).toMatch(/^console:/);
    expect(result.status).toBe("logged");
  });

  it("requires explicit Resend credentials and sender configuration", () => {
    expect(
      () => new ResendEmailAdapter({ apiKey: "", from: "team@example.com" }),
    ).toThrow(/API key is required/);
    expect(
      () => new ResendEmailAdapter({ apiKey: "configured", from: " " }),
    ).toThrow(/sender address is required/);
  });
});

describe("configuredEmailAdapter", () => {
  it("is null without a sender address", () => {
    expect(
      configuredEmailAdapter({ SMTP_HOST: "smtp.example.com" }),
    ).toBeNull();
  });

  it("is null when neither SMTP nor Resend is set", () => {
    expect(configuredEmailAdapter({ AUTH_EMAIL_FROM: "a@b.com" })).toBeNull();
  });

  it("uses SMTP when SMTP_HOST is set, even if a Resend key exists", () => {
    const adapter = configuredEmailAdapter({
      AUTH_EMAIL_FROM: "Bizz2US <a@b.com>",
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "465",
      SMTP_USER: "u",
      SMTP_PASS: "p",
      RESEND_API_KEY: "re_x",
    });
    expect(adapter).toBeInstanceOf(SmtpEmailAdapter);
  });

  it("uses Resend when only the key is set", () => {
    const adapter = configuredEmailAdapter({
      AUTH_EMAIL_FROM: "a@b.com",
      RESEND_API_KEY: "re_x",
    });
    expect(adapter).toBeInstanceOf(ResendEmailAdapter);
  });

  it("rejects a bad SMTP port", () => {
    expect(() =>
      configuredEmailAdapter({
        AUTH_EMAIL_FROM: "a@b.com",
        SMTP_HOST: "h",
        SMTP_PORT: "abc",
      }),
    ).toThrow("SMTP_PORT");
  });
});
