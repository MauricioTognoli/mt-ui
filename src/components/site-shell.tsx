"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowUp, ArrowUpRight, Menu, Moon, Sun, X, Copy, Check } from "lucide-react";
import { useState } from "react";
import { copyText } from "@/lib/copy-text";

const github = "https://github.com/MauricioTognoli/mt-ui";
const links = [["Components","/components"],["Playground","/playground"],["Foundations","/playground/foundations"]];
const init = "pnpm dlx shadcn@latest init";

export function CopyAction({value, label, url=false}: {value:string; label?:string; url?:boolean}) {
  const [status,setStatus] = useState("");
  return <button className="copy-action" aria-label={status || label || "Copy command"} onClick={async ()=>{
    setStatus(await copyText(url ? location.origin + value : value) ? "Copied" : "Copy failed");
    setTimeout(()=>setStatus(""),2000);
  }}><span aria-live="polite">{status || label}</span>{!label && (status==="Copied"?<Check/>:<Copy/>)}</button>;
}

function Brand(){
  return <Link href="/" aria-label="MT UI" className="brand">
    <svg aria-hidden="true" viewBox="0 0 1036 810" fill="currentColor"><path d="M20 98 130 147 289 592 470 280 575 325 310 800 226 744 130 424 130 716 20 653Z M37 85 160 19 250 65 140 132Z M146 145 262 74 383 409 296 562Z M482 266 902 30 1018 79 586 314Z M323 808 590 329 1034 89 1034 192 863 290 863 740 744 807 744 352 622 417 449 740Z M624 435 729 381 729 805 624 737Z M145 528 195 679 145 708Z"/></svg>UI
  </Link>;
}

export function Header({children}:{children:React.ReactNode}){
  const [open,toggle]=useState(false);
  const {resolvedTheme,setTheme}=useTheme();
  return <header lang="en" className="mast" id="top" onKeyDown={e=>{if(e.key==="Escape")toggle(false)}}>
    <div className="frame">
      <Brand/>{children}
      <nav aria-label="Primary" className={open?"expanded":""} onClick={()=>toggle(false)}>
        {links.map(([name,path])=><Link href={path} key={path}>{name}</Link>)}
        <a href={github}>GitHub <ArrowUpRight/></a>
      </nav>
      <button className="square" aria-label="Toggle theme" onClick={()=>setTheme(resolvedTheme==="dark"?"light":"dark")}><Sun className="hidden dark:block"/><Moon className="dark:hidden"/></button>
      <button className="square menu" aria-label="Menu" aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
  </header>;
}

const groups = [
  ["Developers",[...links,["Installation","/#installation"]]],
  ["For AI",[["llms.txt","/llms.txt"],["Full reference","/llms-full.txt"],["Button guide","/llms/mt-button.md"],["Dialog guide","/llms/mt-dialog.md"]]],
  ["MT UI",[["GitHub",github],["Changelog",github+"/blob/main/CHANGELOG.md"],["MT Projects","https://github.com/MauricioTognoli/mt-projects"]]]
] as const;

export function Footer(){
  return <footer lang="en" className="foot"><div className="frame">
    <div className="columns">
      <div><Brand/><h2>Get started <em>in seconds.</em></h2>
        <div className="command"><code>{init}</code><CopyAction value={init}/></div>
        Already using shadcn? <Link href="/components">Browse components →</Link>
      </div>
      {groups.map(([title,list])=><div key={title}><strong>{title}</strong>
        {list.map(([name,path])=><a key={path} href={path}>{name}{name==="GitHub"&&<ArrowUpRight/>}</a>)}
      </div>)}
    </div>
    <div className="legal">© 2026 MT Projects<a href="#top">Back to top <ArrowUp/></a></div>
  </div></footer>;
}
