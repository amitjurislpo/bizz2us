"use client";

import { Button, Select } from "@bizz2us/ui";
import { useActionState } from "react";
import { notifying } from "../../../../src/components/notify";
import { assignOrderAction, type OrderFormState } from "./actions";

const initial: OrderFormState = { error: null, done: false };

export function AssignForm({
  orderId,
  current,
  staff,
}: {
  orderId: string;
  current: string | null;
  staff: { id: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(
    notifying(assignOrderAction),
    initial,
  );
  return (
    <form action={action} className="stack">
      <input type="hidden" name="orderId" value={orderId} />
      <Select
        defaultValue={current ?? ""}
        label="Assigned to"
        name="assigneeId"
      >
        <option value="">Unassigned</option>
        {staff.map((person) => (
          <option key={person.id} value={person.id}>
            {person.label}
          </option>
        ))}
      </Select>
      <Button disabled={pending} type="submit">
        {pending ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}
