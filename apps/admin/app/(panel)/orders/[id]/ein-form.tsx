"use client";

import { Button } from "@juris/ui";
import { useActionState } from "react";
import { saveEinAction, type OrderFormState } from "./actions";

const initial: OrderFormState = { error: null, done: false };

export function EinForm({
  orderId,
  ein,
}: Readonly<{ orderId: string; ein: string | null }>) {
  const [state, action, pending] = useActionState(saveEinAction, initial);

  return (
    <form action={action} className="stack">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="ui-field">
        <label className="ui-label" htmlFor="company-ein">
          EIN (shown to the customer in their profile)
        </label>
        <input
          key={ein ?? ""}
          id="company-ein"
          name="ein"
          className="ui-input"
          defaultValue={ein ?? ""}
          placeholder="12-3456789"
          inputMode="numeric"
          maxLength={10}
          autoComplete="off"
        />
      </div>
      {state.error ? (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      ) : null}
      {state.done ? <p role="status">EIN saved.</p> : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Saving..." : "Save EIN"}
      </Button>
    </form>
  );
}
