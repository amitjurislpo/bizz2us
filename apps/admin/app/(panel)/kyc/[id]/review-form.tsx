"use client";

import { Button } from "@bizz2us/ui";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { notifying } from "../../../../src/components/notify";
import { approveKycAction, rejectKycAction, type ReviewState } from "./actions";

const initial: ReviewState = { error: null };

type Review = typeof approveKycAction;

export function ReviewForms({ id }: Readonly<{ id: string }>) {
  const router = useRouter();
  /** A reviewed document goes back to the queue; the message follows it there. */
  const review = (action: Review) =>
    notifying(async (previous: ReviewState, data: FormData) => {
      const result = await action(previous, data);
      if (!result.error) router.push("/kyc");
      return result;
    });
  const [, approve, approving] = useActionState(
    review(approveKycAction),
    initial,
  );
  const [, reject, rejecting] = useActionState(
    review(rejectKycAction),
    initial,
  );
  const busy = approving || rejecting;

  return (
    <div className="kyc-actions">
      <form action={approve} className="stack">
        <input type="hidden" name="id" value={id} />
        <Button type="submit" disabled={busy}>
          {approving ? "Approving..." : "Approve document"}
        </Button>
      </form>
      <form action={reject} className="stack">
        <input type="hidden" name="id" value={id} />
        <div className="ui-field">
          <label className="ui-label" htmlFor="reason">
            Reason for rejection
          </label>
          <textarea
            id="reason"
            name="reason"
            className="ui-input"
            rows={4}
            maxLength={500}
            required
          />
          <span className="ui-field-helper">
            The customer receives this reason by email and must upload again.
          </span>
        </div>
        <Button type="submit" variant="danger" disabled={busy}>
          {rejecting ? "Rejecting..." : "Reject and email customer"}
        </Button>
      </form>
    </div>
  );
}
