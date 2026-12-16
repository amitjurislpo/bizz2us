import { Card } from "@juris/ui";
import { ResetForm } from "./reset-form";
import { TeamBadge } from "../../src/components/TeamBadge";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <main className="center-screen">
      <Card solid className="auth-card">
        <h1>Reset password</h1>
        <TeamBadge />
        <ResetForm />
      </Card>
    </main>
  );
}
