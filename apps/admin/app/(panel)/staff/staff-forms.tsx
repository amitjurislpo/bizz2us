"use client";

import { Badge, Button, Input, Modal } from "@bizz2us/ui";
import { useActionState, useOptimistic, useState } from "react";
import { Toast } from "../../../src/components/Toast";
import {
  changeStaffAction,
  createStaffAction,
  type StaffFormState,
} from "./actions";

const initial: StaffFormState = {
  error: null,
  notice: null,
  credentials: null,
};

function Result({ state }: { state: StaffFormState }) {
  return (
    <>
      {state.error ? (
        <Toast signal={state} tone="error" seconds={6}>
          {state.error}
        </Toast>
      ) : null}
      {state.notice && !state.credentials ? (
        <Toast signal={state} tone="success">
          {state.notice}
        </Toast>
      ) : null}
      {state.credentials ? (
        <Toast signal={state} tone="success" seconds={null}>
          {state.notice ? <p>{state.notice}</p> : null}
          <p>
            Temporary password for {state.credentials.email}:{" "}
            <code>{state.credentials.password}</code>
          </p>
          <p className="muted">Shown only now. Copy it before closing.</p>
        </Toast>
      ) : null}
    </>
  );
}

export function CreateStaffForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: StaffFormState, formData: FormData) => {
      const next = await createStaffAction(previous, formData);
      if (!next.error) setOpen(false);
      return next;
    },
    initial,
  );
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        Add staff user
      </Button>
      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title="Add a staff user"
      >
        <form action={action} className="mg-form" noValidate>
          <p className="muted">
            We email the login link to the new person. The first time, they
            reset their password with "Forgot password", then sign in with
            email, password and a code we email to them.
          </p>
          <div className="mg-fields">
            <Input label="Name" name="name" autoComplete="off" required />
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="off"
              required
            />
          </div>
          {state.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
          <div className="mg-actions">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create staff user"}
            </Button>
          </div>
        </form>
      </Modal>
      {state.notice ? (
        <Toast signal={state} tone="success" seconds={8}>
          {state.notice}
        </Toast>
      ) : null}
    </>
  );
}

export interface StaffRowProps {
  userId: string;
  role: "STAFF" | "SUPER_ADMIN";
  active: boolean;
  isSelf: boolean;
  locked: boolean;
  created: string;
}

/** What the row will look like once the chosen button's change is saved. */
function expected(
  row: { role: StaffRowProps["role"]; active: boolean; locked: boolean },
  intent: FormDataEntryValue | null,
) {
  if (intent === "makeStaff") return { ...row, role: "STAFF" as const };
  if (intent === "makeSuperAdmin") {
    return { ...row, role: "SUPER_ADMIN" as const };
  }
  if (intent === "disable") return { ...row, active: false };
  if (intent === "enable") return { ...row, active: true };
  if (intent === "unlock") return { ...row, locked: false };
  return row;
}

/**
 * The cells of one staff row after the name. They change the moment a button is clicked; if the
 * server refuses, they go back and the reason is shown.
 */
export function StaffRowCells({
  userId,
  role,
  active,
  isSelf,
  locked,
  created,
}: StaffRowProps) {
  const [row, expect] = useOptimistic({ role, active, locked }, expected);
  const [state, action, pending] = useActionState(
    async (previous: StaffFormState, formData: FormData) => {
      expect(formData.get("intent"));
      return changeStaffAction(previous, formData);
    },
    initial,
  );
  const button = (
    intent: string,
    label: string,
    variant: "outline" | "danger",
  ) => (
    <Button
      type="submit"
      name="intent"
      value={intent}
      size="sm"
      variant={variant}
      disabled={pending}
    >
      {label}
    </Button>
  );

  return (
    <>
      <td data-label="Role">
        <Badge variant="info">
          {row.role === "SUPER_ADMIN" ? "Super admin" : "Staff"}
        </Badge>
      </td>
      <td data-label="Status">
        <div className="status-cell">
          <Badge variant={row.active ? "success" : "danger"}>
            {row.active ? "Active" : "Disabled"}
          </Badge>
          {row.locked ? <Badge variant="danger">Sign-in blocked</Badge> : null}
        </div>
      </td>
      <td data-label="Created">{created}</td>
      <td data-label="Actions">
        <form action={action} className="mg-form">
          <input type="hidden" name="userId" value={userId} />
          <div className="mg-row-actions">
            {row.role === "STAFF"
              ? button("makeSuperAdmin", "Change to super admin", "outline")
              : isSelf
                ? null
                : button("makeStaff", "Change to staff", "outline")}
            {row.active
              ? isSelf
                ? null
                : button("disable", "Disable", "danger")
              : button("enable", "Enable", "outline")}
            {button("resetPassword", "Reset password", "outline")}
            {row.locked ? button("unlock", "Unlock sign-in", "danger") : null}
          </div>
          <Result state={state} />
        </form>
      </td>
    </>
  );
}
