import { describe, expect, it } from "vitest";
import {
  canTransition,
  currentKycStatuses,
  missingKycTypes,
  getAllowedTransitions,
  transitionStatus,
} from "./status.js";

describe("order status machine", () => {
  it("allows the formation happy path and requires EIN only when ordered", () => {
    expect(canTransition("DRAFT", "PAID", { kind: "FORMATION" })).toBe(true);
    expect(
      canTransition("APPROVED_BY_STATE", "COMPLETED", {
        kind: "FORMATION",
        einOrdered: false,
      }),
    ).toBe(true);
    expect(
      canTransition("APPROVED_BY_STATE", "EIN_RECEIVED", {
        kind: "FORMATION",
        einOrdered: true,
      }),
    ).toBe(true);
  });

  it("only marks details ready when details and at least one KYC document are approved", () => {
    expect(
      canTransition("DETAILS_PENDING", "READY_FOR_REVIEW", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [{ status: "APPROVED" }],
      }),
    ).toBe(true);
    expect(
      canTransition("DETAILS_PENDING", "READY_FOR_REVIEW", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [{ status: "REJECTED" }],
      }),
    ).toBe(false);
  });

  it("blocks filing until details and every KYC document are complete", () => {
    expect(
      canTransition("READY_FOR_REVIEW", "FILING_SUBMITTED", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [{ status: "APPROVED" }, { status: "APPROVED" }],
      }),
    ).toBe(true);
    expect(
      canTransition("READY_FOR_REVIEW", "FILING_SUBMITTED", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [{ status: "APPROVED" }, { status: "PENDING" }],
      }),
    ).toBe(false);
    expect(
      canTransition("READY_FOR_REVIEW", "FILING_SUBMITTED", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [],
      }),
    ).toBe(false);
    expect(
      canTransition("DETAILS_PENDING", "READY_FOR_REVIEW", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [],
      }),
    ).toBe(false);
  });

  it("returns rejected KYC or incomplete details to details pending", () => {
    expect(
      transitionStatus("READY_FOR_REVIEW", "DETAILS_PENDING", {
        kind: "FORMATION",
        detailsComplete: true,
        kycDocuments: [{ status: "REJECTED" }],
      }).to,
    ).toBe("DETAILS_PENDING");
    expect(
      canTransition("READY_FOR_REVIEW", "DETAILS_PENDING", {
        kind: "FORMATION",
        detailsComplete: false,
        kycDocuments: [{ status: "APPROVED" }],
      }),
    ).toBe(true);
  });

  it("uses the consultation status sequence", () => {
    expect(getAllowedTransitions("PAID", { kind: "CONSULTATION" })).toEqual([
      "BOOKED",
    ]);
    expect(() =>
      transitionStatus("DRAFT", "COMPLETED", { kind: "CONSULTATION" }),
    ).toThrow(/Invalid order status transition/);
  });
});

describe("registered agent gate", () => {
  it("blocks the state filing while a required registered agent is unpaid", () => {
    const base = {
      kind: "FORMATION" as const,
      detailsComplete: true,
      kycDocuments: [{ status: "APPROVED" as const }],
    };
    expect(
      canTransition("READY_FOR_REVIEW", "FILING_SUBMITTED", {
        ...base,
        registeredAgentMissing: true,
      }),
    ).toBe(false);
    expect(
      canTransition("READY_FOR_REVIEW", "FILING_SUBMITTED", {
        ...base,
        registeredAgentMissing: false,
      }),
    ).toBe(true);
  });
});

describe("currentKycStatuses", () => {
  const doc = (docType: string, status: string, day: number) => ({
    docType,
    status,
    createdAt: new Date(2026, 0, day),
  });

  it("drops a rejected upload once the same document is uploaded again", () => {
    expect(
      currentKycStatuses([
        doc("PASSPORT", "REJECTED", 1),
        doc("passport", "APPROVED", 2),
      ]),
    ).toEqual(["APPROVED"]);
  });

  it("keeps a rejection that has no newer upload", () => {
    expect(
      currentKycStatuses([
        doc("PASSPORT", "APPROVED", 1),
        doc("ADDRESS_PROOF", "REJECTED", 2),
      ]),
    ).toEqual(["APPROVED", "REJECTED"]);
  });
});

describe("required KYC documents", () => {
  const required = ["PASSPORT", "ADDRESS_PROOF"];

  it("lists the types without an approved upload", () => {
    expect(
      missingKycTypes(
        [
          { docType: "passport", status: "APPROVED" },
          { docType: "ADDRESS_PROOF", status: "PENDING" },
        ],
        required,
      ),
    ).toEqual(["ADDRESS_PROOF"]);
  });

  it("blocks review while a required document is missing", () => {
    const context = {
      kind: "FORMATION" as const,
      detailsComplete: true,
      kycDocuments: [{ status: "APPROVED" as const }],
    };
    expect(
      canTransition("DETAILS_PENDING", "READY_FOR_REVIEW", {
        ...context,
        requiredKycMissing: true,
      }),
    ).toBe(false);
    expect(canTransition("DETAILS_PENDING", "READY_FOR_REVIEW", context)).toBe(
      true,
    );
  });
});

describe("registered agent add-on", () => {
  const context = { kind: "SERVICES" as const, agentAddon: true };

  it("is completed directly, without details or KYC", () => {
    expect(getAllowedTransitions("PAID", context)).toEqual(["COMPLETED"]);
    expect(getAllowedTransitions("DETAILS_PENDING", context)).toEqual([
      "COMPLETED",
    ]);
  });

  it("has no filing steps and still needs payment first", () => {
    expect(canTransition("DRAFT", "COMPLETED", context)).toBe(false);
    expect(canTransition("DRAFT", "PAID", context)).toBe(true);
    expect(canTransition("PAID", "DETAILS_PENDING", context)).toBe(false);
  });

  it("does not change other service orders", () => {
    expect(canTransition("PAID", "COMPLETED", { kind: "SERVICES" })).toBe(
      false,
    );
  });
});
