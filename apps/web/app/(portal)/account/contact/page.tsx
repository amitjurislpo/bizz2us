import { requireUnlocked } from "../../../../src/lib/portal-access";
import { prisma } from "@juris/db";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import { CONTACT_EMAIL, CONTACT_PHONES } from "../../../../content/contact";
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
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(
    /\D/g,
    "",
  );

  return (
    <div className="pt-stack">
      <div className="pt-pagehead">
        <h1>Contact us</h1>
        <p className="pt-muted">
          Call or email us. We reply within our working hours (IST).
        </p>
      </div>

      <section className="pt-card">
        <ul className="pt-list">
          {CONTACT_PHONES.map((phone) => (
            <li key={phone.tel}>
              <strong>{phone.label}: </strong>
              <a href={`tel:${phone.tel}`}>{phone.display}</a>
            </li>
          ))}
          <li>
            <strong>Email: </strong>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </li>
          {whatsapp ? (
            <li>
              <strong>WhatsApp: </strong>
              <a href={`https://wa.me/${whatsapp}`}>Chat with us</a>
            </li>
          ) : null}
        </ul>
      </section>

      <ContactForm
        email={user.email}
        name={shownName.length > 1 ? shownName : user.email}
      />
    </div>
  );
}
