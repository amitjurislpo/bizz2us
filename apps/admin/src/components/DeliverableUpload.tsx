"use client";

import { Button, Input } from "@juris/ui";
import { useActionState, useState } from "react";
import {
  uploadDeliverableAction,
  type DeliverableState,
} from "../lib/deliverables-actions";

// Same limit as MAX_DELIVERABLE_BYTES on the server.
const MAX_MB = 15;

const initial: DeliverableState = { error: null, done: false };

/** Upload form for a finished document. Mount it on the order page with the order id. */
export function DeliverableUpload({ orderId }: Readonly<{ orderId: string }>) {
  const [state, action, pending] = useActionState(
    uploadDeliverableAction,
    initial,
  );

  const [tooBig, setTooBig] = useState(false);

  return (
    <form
      action={action}
      className="stack"
      onChange={(event) => {
        const input = event.target as unknown as HTMLInputElement;
        if (input.type !== "file") return;
        setTooBig((input.files?.[0]?.size ?? 0) > MAX_MB * 1024 * 1024);
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <Input
        label="Document name"
        name="type"
        maxLength={80}
        helperText="For example: Certificate of formation, EIN letter."
        required
      />
      <Input
        label="File"
        name="file"
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        helperText="PDF, PNG or JPG, up to 15 MB. The customer is emailed."
        required
      />
      {tooBig ? (
        <p role="alert" className="form-error">
          This file is larger than {MAX_MB} MB. Choose a smaller one.
        </p>
      ) : null}
      {state.error ? (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      ) : null}
      {state.done ? (
        <p role="status" className="muted">
          Uploaded. The customer has been emailed.
        </p>
      ) : null}
      <Button type="submit" disabled={pending || tooBig}>
        {pending ? "Uploading..." : "Upload document"}
      </Button>
    </form>
  );
}
