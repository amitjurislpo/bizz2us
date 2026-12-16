import { Card } from "@juris/ui";
import { redirect } from "next/navigation";
import { auth } from "../../auth";
import { TeamBadge } from "../../src/components/TeamBadge";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if ((await auth())?.user) redirect("/");

  return (
    <main className="center-screen">
      <Card solid className="auth-card">
        <h1>Admin sign in</h1>
        <TeamBadge />
        <LoginForm />
      </Card>
    </main>
  );
}
