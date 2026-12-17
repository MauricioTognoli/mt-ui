import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";
import { Studio } from "@/components/studio";
import Link from 'next/link';
import { CopyAction } from "@/components/site-shell";
import { getRegistryUrl } from "@/lib/site-url";
import { ArrowUpRight, SquareTerminal } from "lucide-react";

const origin = getSiteUrl();
const title = "MT UI";
const description = "Componentes accesibles para React y Next.js con Tailwind CSS. Explorá ejemplos e instalá el código con shadcn.";

export const metadata: Metadata = {
  title,
  description,
  ...(origin ? { alternates: { canonical: origin + "/" } } : {}),
  openGraph: { title, description, siteName: title, type: "website", ...(origin ? { url: origin + "/" } : {}) },
  twitter: { card: "summary", title, description },
};

export default function Home() {
  return (
    <main className="home" lang="en">
      {origin && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebSite", name: title, url: origin + "/", description,
      }).replaceAll("<", "\\u003c") }} />}
      <section className="hero">
        <small>MT UI　 /　 OPEN CODE</small>
        <h1>Build interfaces<em>your way<span>.</span></em></h1>
        <p>Accessible React components. Copy, customize, ship.</p>
        <div className="actions"><Link href="/components">Browse components <ArrowUpRight/></Link><Link href="/playground"><SquareTerminal/> Playground</Link></div>
      </section>
      <div className="frame shelf">
        <div className="row"><h2>Make it <em>yours.</em></h2><Link href="/playground">Open playground ↗</Link></div>
        <p>Change a prop. See the result. Copy the JSX.</p>
        <Studio home base={getRegistryUrl()}/>
        <section className="shelf agents">
          <h2>Bring MT UI to <em>your agent.</em></h2>
          <p>Component APIs, examples and installation guides in plain text.</p>
          <div className="actions"><CopyAction label="Copy llms.txt URL" value="/llms.txt" url/><Link href="/llms-full.txt">Full reference</Link></div>
        </section>
      </div>
    </main>
  );
}
