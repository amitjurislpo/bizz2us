import { FinalShell } from "../components/marketing/final/Shell";
import "./(marketing)/subpages.css";

export const metadata = { title: "Page not found | Bizz2US" };

export default function NotFound() {
  return (
    <FinalShell>
      <main className="subpage" data-page="misc" id="app">
        <section className="sec">
          <div className="container">
            <h1>Page not found</h1>
            <p>The page you asked for does not exist or has moved.</p>
            <p style={{ marginTop: 16 }}>
              <a className="btn btn-primary" href="/">
                Go to the home page
              </a>
            </p>
          </div>
        </section>
      </main>
    </FinalShell>
  );
}
