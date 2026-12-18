import { requireUnlocked } from "../../../../src/lib/portal-access";
import { prisma } from "@bizz2us/db";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import { displayName } from "../../../../src/lib/portal";
import { ContactForm } from "./contact-form";

export const metadata = { title: "Contact us | Bizz2US" };

export default async function ContactPage() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) redirect("/login?next=/account/contact");
  await requireUnlocked(session.user.id);
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true },
  });
  if (!user) redirect("/login?next=/account/contact");
  // The enquiry needs a name of at least two characters.
  const shownName = displayName(user.name, user.email);
  return (
    <div className="pt-stack">
      <div className="pt-pagehead">
        <h1>Contact us</h1>
        <p className="pt-muted">
          Send us a message. We reply within our working hours (IST).
        </p>
      </div>

      <ContactForm
        email={user.email}
        name={shownName.length > 1 ? shownName : user.email}
      />
    </div>
  );
}
