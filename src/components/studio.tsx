"use client";

import { useState } from "react";
import { useRegistryBase } from "./registry-command";
import Link from 'next/link';
import { CopyAction } from "./site-shell";
import { dialogDefaults, buttonDefaults, usePlayground, PlaygroundControls, configuredButton, configuredDialog } from "./catalog/playground";

const runners = ["pnpm dlx","npx","yarn dlx","bunx"];

export function Studio({base,home=false}:{base?:string;home?:boolean}){
  const state=usePlayground();
  const [dialog,select]=useState(false);
  const [runner,choose]=useState(runners[0]);
  const {preview,code}=dialog?configuredDialog(state.dialog):configuredButton(state.button);
  const command=runner+" shadcn@latest add "+useRegistryBase(base)+"/mt-"+(dialog?"dialog":"button")+".json";
  return <>
    <div className="studio" lang="en">
      <div className="bar">
        <button aria-pressed={!dialog} onClick={()=>select(false)}>Button</button> /
        <button aria-pressed={dialog} onClick={()=>select(true)}>Dialog</button>
        <button onClick={()=>dialog?state.setDialog(dialogDefaults):state.setButton(buttonDefaults)}>Reset settings</button>
      </div>
      <div className="work"><div className="dots">{preview}</div><PlaygroundControls state={state} isDialog={dialog}/></div>
      <div className="bar"><details><summary>View JSX</summary><code>{code}</code></details><CopyAction label="Copy JSX" value={code}/></div>
    </div>
    {home && <section className="shelf"><div className="row"><h2>Explore the <em>library.</em></h2><Link href="/components">All components →</Link><Link href="/blocks">Blocks</Link></div>
      <div className="examples">{["Button","Dialog"].map((title,i)=><Link key={title} href={"/components/"+title.toLowerCase()}>
        <Sample dialog={!!i}/><small>{i?"Overlays":"Forms"}</small><h3>{title} <span>→</span></h3>
        <p>{i?"Focus on a task without leaving the page.":"Trigger an action or submit a form."}</p></Link>)}</div>
    </section>}
    <section className="shelf install" lang="en" id="installation">
      <h2>{home?<>Your project. <em>Your code.</em></>:"Installation"}</h2>
      <p>Install with shadcn or copy the source into your app.</p>
      <div>{runners.map(r=><button key={r} aria-pressed={runner===r} onClick={()=>choose(r)}>{r==="npx"?"npm":r.split(" ")[0]}</button>)}</div>
      <div className="command"><code>{command}</code><CopyAction value={command} label="Copy"/></div>
      <Link href={"/components/"+(dialog?"dialog":"button")+"#install"}>Manual installation →</Link>
      {home&&<p className="stack">Works with　 React 19　 /　 Next.js　 /　 Vite　 /　 Tailwind CSS 4</p>}
    </section>
  </>;
}

export function Sample({dialog}:{dialog:boolean}){
  return <div className="dots sample" aria-hidden="true">{dialog?<div><strong>Rename profile</strong><p>Display name</p><span>Alex Morgan</span><b>Cancel</b><b>Apply</b></div>:<><b>Continue</b><b>Cancel</b></>}</div>;
}
