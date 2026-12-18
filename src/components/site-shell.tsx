"use client";
import { LanguageSelect, useLanguage, T } from "@/components/language";

import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowUp, ArrowUpRight, Menu, Moon, Sun, X, Copy, Check } from "lucide-react";
import { useState } from "react";
import { copyText } from "@/lib/copy-text";

const github = "https://github.com/MauricioTognoli/mt-ui";
const links = [["Components","/components"],["Playground","/playground"],["Foundations","/playground/foundations"]];
const init = "pnpm dlx shadcn@latest init";

export function CopyAction({value, label, url=false}: {value:string; label?:string; url?:boolean}) {
  const { t } = useLanguage();
  const [status,setStatus] = useState("");
  return <button className="copy-action" aria-label={t(status || label || "Copy command")} onClick={async ()=>{
    setStatus(await copyText(url ? location.origin + value : value) ? "Copied" : "Copy failed");
    setTimeout(()=>setStatus(""),2000);
  }}><span aria-live="polite">{t(status || label || "")}</span>{!label && (status==="Copied"?<Check/>:<Copy/>)}</button>;
}

function Brand(){
  return <Link href="/" aria-label="MT UI" className="brand">
    <span className="brand-mark" aria-hidden="true"/>
  </Link>;
}

export function Header({children}:{children:React.ReactNode}){
  const { t } = useLanguage();
  const [open,toggle]=useState(false);
  const {resolvedTheme,setTheme}=useTheme();
  return <header className="mast" id="top" onKeyDown={e=>{if(e.key==="Escape")toggle(false)}}>
    <div className="frame">
      <Brand/>{children}
      <nav aria-label={t("Primary")} className={open?"expanded":""} onClick={()=>toggle(false)}>
        {links.map(([name,path])=><Link href={path} key={path}><T>{name}</T></Link>)}
        <a href={github}>GitHub <ArrowUpRight/></a>
      </nav>
      <LanguageSelect/>
      <button className="square" aria-label={t("Toggle theme")} onClick={()=>setTheme(resolvedTheme==="dark"?"light":"dark")}><Sun className="hidden dark:block"/><Moon className="dark:hidden"/></button>
      <button className="square menu" aria-label={t("Menu")} aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
  </header>;
}

const groups = [
  ["Developers",[...links,["Installation","/#installation"]]],
  ["For AI",[["llms.txt","/llms.txt"],["Full reference","/llms-full.txt"],["Button guide","/llms/mt-button.md"],["Dialog guide","/llms/mt-dialog.md"]]],
  ["MT UI",[["GitHub",github],["Changelog",github+"/blob/main/CHANGELOG.md"],["MT Projects","https://github.com/MauricioTognoli/mt-projects"]]]
] as const;

export function Footer(){
  return <footer className="foot"><div className="frame">
    <div className="columns">
      <div><Brand/><h2><T>Get started</T> <em><T>in seconds.</T></em></h2>
        <div className="command"><code>{init}</code><CopyAction value={init}/></div>
        <T>Already using shadcn?</T> <Link href="/components"><T>Browse components →</T></Link>
      </div>
      {groups.map(([title,list])=><div key={title}><strong><T>{title}</T></strong>
        {list.map(([name,path])=><a key={path} href={path}><T>{name}</T>{name==="GitHub"&&<ArrowUpRight/>}</a>)}
      </div>)}
    </div>
    <div className="legal">© 2026 MT Projects<a href="#top"><T>Back to top</T> <ArrowUp/></a></div>
  </div></footer>;
}
