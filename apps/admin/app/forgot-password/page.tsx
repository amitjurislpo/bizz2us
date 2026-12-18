import { Card, ShieldBadge } from "@bizz2us/ui";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <main className="center-screen">
      <Card solid className="auth-card">
        <h1>Reset password</h1>
        <ShieldBadge>For the Bizz2US team</ShieldBadge>
        <ResetForm />
      </Card>
    </main>
  );
}
