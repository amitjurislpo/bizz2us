import { randomUUID } from "node:crypto";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";

export interface EmailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html?: string;
}

export interface EmailSendResult {
  readonly id: string;
  readonly status: "accepted" | "logged";
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<EmailSendResult>;
}

export interface ResendEmailAdapterConfig {
  readonly apiKey: string;
  readonly from: string;
  readonly replyTo?: string;
}

export class ResendEmailAdapter implements EmailAdapter {
  private readonly client: Resend;

  constructor(private readonly config: ResendEmailAdapterConfig) {
    if (!config.apiKey.trim()) throw new Error("Resend API key is required");
    if (!config.from.trim())
      throw new Error("Resend sender address is required");
    this.client = new Resend(config.apiKey);
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    const response = await this.client.emails.send({
      from: this.config.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html === undefined ? {} : { html: message.html }),
      ...(this.config.replyTo === undefined
        ? {}
        : { replyTo: this.config.replyTo }),
    });

    if (response.error) {
      throw new Error(
        `Resend failed to accept email: ${response.error.message}`,
      );
    }
    if (!response.data?.id) {
      throw new Error("Resend returned no email id");
    }
    return { id: response.data.id, status: "accepted" };
  }
}

export interface SmtpEmailAdapterConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly pass: string;
  readonly from: string;
  readonly replyTo?: string;
  /** true for port 465 (TLS from the start); false uses STARTTLS on 587. */
  readonly secure?: boolean;
}

/** Sends through any SMTP server (Gmail, Zoho, a hosting provider, SES SMTP...). */
export class SmtpEmailAdapter implements EmailAdapter {
  private readonly transport: Transporter;

  constructor(private readonly config: SmtpEmailAdapterConfig) {
    if (!config.host.trim()) throw new Error("SMTP host is required");
    if (!config.from.trim()) throw new Error("SMTP sender address is required");
    this.transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure ?? config.port === 465,
      auth: { user: config.user, pass: config.pass },
    });
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    const info = await this.transport.sendMail({
      from: this.config.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html === undefined ? {} : { html: message.html }),
      ...(this.config.replyTo === undefined
        ? {}
        : { replyTo: this.config.replyTo }),
    });
    if (!info.accepted?.length) {
      throw new Error("SMTP server did not accept the email");
    }
    return { id: info.messageId, status: "accepted" };
  }
}

type EmailEnv = Record<string, string | undefined>;

/**
 * The real email adapter the environment asks for, or null when none is set up.
 * SMTP wins when SMTP_HOST is set (SMTP_PORT, SMTP_USER, SMTP_PASS, AUTH_EMAIL_FROM);
 * otherwise Resend when RESEND_API_KEY is set (with AUTH_EMAIL_FROM).
 */
export function configuredEmailAdapter(
  env: EmailEnv = process.env,
): EmailAdapter | null {
  const from = env.AUTH_EMAIL_FROM?.trim();
  if (!from) return null;
  const host = env.SMTP_HOST?.trim();
  if (host) {
    const port = Number(env.SMTP_PORT ?? 587);
    if (!Number.isInteger(port) || port <= 0) {
      throw new Error("SMTP_PORT must be a port number");
    }
    return new SmtpEmailAdapter({
      host,
      port,
      user: env.SMTP_USER ?? "",
      pass: env.SMTP_PASS ?? "",
      from,
    });
  }
  const apiKey = env.RESEND_API_KEY?.trim();
  if (apiKey) return new ResendEmailAdapter({ apiKey, from });
  return null;
}

export type ConsoleEmailLogger = (message: EmailMessage) => void;

export class ConsoleEmailAdapter implements EmailAdapter {
  constructor(
    private readonly log: ConsoleEmailLogger = (message) => {
      console.info("Email logged to console; no email was delivered.", message);
    },
  ) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    this.log(message);
    return { id: `console:${randomUUID()}`, status: "logged" };
  }
}

export class InMemoryEmailAdapter implements EmailAdapter {
  readonly sent: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<EmailSendResult> {
    this.sent.push(message);
    return { id: `mock_email_${this.sent.length}`, status: "logged" };
  }
}
