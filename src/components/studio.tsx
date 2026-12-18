"use client";
import { T } from "@/components/language";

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
    <div className="studio">
      <div className="bar">
        <button aria-pressed={!dialog} onClick={()=>select(false)}>Button</button> /
        <button aria-pressed={dialog} onClick={()=>select(true)}>Dialog</button>
        <button onClick={()=>dialog?state.setDialog(dialogDefaults):state.setButton(buttonDefaults)}><T>Reset settings</T></button>
      </div>
      <div className="work"><div className="dots">{preview}</div><PlaygroundControls state={state} isDialog={dialog}/></div>
      <div className="bar"><details><summary><T>View JSX</T></summary><code>{code}</code></details><CopyAction label="Copy JSX" value={code}/></div>
    </div>
    {home && <section className="shelf"><div className="row"><h2><T>Explore the</T> <em><T>library.</T></em></h2><Link href="/components"><T>All components →</T></Link><Link href="/blocks"><T>Blocks</T></Link></div>
      <div className="examples">{["Button","Dialog"].map((title,i)=><Link key={title} href={"/components/"+title.toLowerCase()}>
        <Sample dialog={!!i}/><small><T>{i?"Overlays":"Forms"}</T></small><h3>{title} <span>→</span></h3>
        <p><T>{i?"Focus on a task without leaving the page.":"Trigger an action or submit a form."}</T></p></Link>)}</div>
    </section>}
    <section className="shelf install" id="installation">
      <h2>{home?<><T>Your project.</T> <em><T>Your code.</T></em></>:<T>Installation</T>}</h2>
      <p><T>Install with shadcn or copy the source into your app.</T></p>
      <div>{runners.map(r=><button key={r} aria-pressed={runner===r} onClick={()=>choose(r)}>{r==="npx"?"npm":r.split(" ")[0]}</button>)}</div>
      <div className="command"><code>{command}</code><CopyAction value={command} label="Copy"/></div>
      <Link href={"/components/"+(dialog?"dialog":"button")+"#install"}><T>Manual installation →</T></Link>
      {home&&<p className="stack"><T>Works with</T>　 React 19　 /　 Next.js　 /　 Vite　 /　 Tailwind CSS 4</p>}
    </section>
  </>;
}

export function Sample({dialog}:{dialog:boolean}){
  return <div className="dots sample" aria-hidden="true">{dialog?<div><strong><T>Rename profile</T></strong><p><T>Display name</T></p><span>Alex Morgan</span><b><T>Cancel</T></b><b><T>Apply</T></b></div>:<><b><T>Continue</T></b><b><T>Cancel</T></b></>}</div>;
}
