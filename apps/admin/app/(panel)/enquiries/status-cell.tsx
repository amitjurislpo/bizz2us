"use client";

import { Badge, Button } from "@bizz2us/ui";
import { useOptimistic } from "react";
import { notify } from "../../../src/components/notify";
import { setEnquiryStatusAction } from "./actions";

/** Status and its button. The badge changes on click, while the save runs behind it. */
export function EnquiryStatus({
  id,
  status,
  handledAt,
  canEdit,
}: Readonly<{
  id: string;
  status: "NEW" | "HANDLED";
  handledAt: string | null;
  canEdit: boolean;
}>) {
  const [shown, setShown] = useOptimistic(status);
  const next = shown === "NEW" ? "HANDLED" : "NEW";

  return (
    <div className="status-cell">
      {shown === "NEW" ? (
        <Badge variant="warning">New</Badge>
      ) : (
        <>
          <Badge variant="success">Handled</Badge>
          {handledAt ? <span className="muted nowrap">{handledAt}</span> : null}
        </>
      )}
      {canEdit ? (
        <form
          action={async (formData) => {
            setShown(next);
            notify(await setEnquiryStatusAction(formData));
          }}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={next} />
          <Button size="sm" type="submit" variant="outline">
            {shown === "NEW" ? "Mark handled" : "Mark as new"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
