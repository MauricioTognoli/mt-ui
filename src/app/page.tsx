import { WaveControl } from "@/components/wave-control";
import { T } from "@/components/language";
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
    <main className="home">
      {origin && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebSite", name: title, url: origin + "/", description,
      }).replaceAll("<", "\\u003c") }} />}
      <section className="hero">
        <small><T>MT UI　 /　 OPEN CODE</T></small>
        <h1><T>Build interfaces</T><em><T>your way</T><span>.</span></em></h1>
        <p><T>Accessible React components. Copy, customize, ship.</T></p>
        <div className="actions"><Link href="/components"><T>Browse components</T> <ArrowUpRight/></Link><Link href="/playground"><SquareTerminal/> Playground</Link></div>
        <WaveControl/>
      </section>
      <div className="frame shelf">
        <div className="row"><h2><T>Make it</T> <em><T>yours.</T></em></h2><Link href="/playground"><T>Open playground ↗</T></Link></div>
        <p><T>Change a prop. See the result. Copy the JSX.</T></p>
        <Studio home base={getRegistryUrl()}/>
        <section className="shelf agents">
          <h2><T>Bring MT UI to</T> <em><T>your agent.</T></em></h2>
          <p><T>Component APIs, examples and installation guides in plain text.</T></p>
          <div className="actions"><CopyAction label="Copy llms.txt URL" value="/llms.txt" url/><Link href="/llms-full.txt"><T>Full reference</T></Link></div>
        </section>
      </div>
    </main>
  );
}
