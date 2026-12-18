import { T } from "@/components/language";
import { CopyButton } from "./copy-button";
import { Section, SubHeading } from "./section";
import { tokenGroups, type TokenInfo } from "./tokens";

const stripeSurfaces = ["background", "card", "popover"];

function Swatch({ token }: { token: TokenInfo }) {
  if (!token.translucent) {
    return (
      <div
        className="h-16 rounded-md border"
        style={{ background: `var(${token.cssVar})` }}
        aria-hidden="true"
      />
    );
  }
  return (
    <div className="grid gap-1" aria-hidden="true">
      <div className="grid h-16 grid-cols-3 overflow-hidden rounded-md border">
        {stripeSurfaces.map((surface) => (
          <div key={surface} style={{ background: `var(--${surface})` }}>
            <div className="size-full" style={{ background: `var(${token.cssVar})` }} />
          </div>
        ))}
      </div>
      <span className="text-xs text-muted-foreground">sobre background, card y popover</span>
    </div>
  );
}

function TokenCard({ token }: { token: TokenInfo }) {
  return (
    <li className="grid min-w-0 content-start gap-3 rounded-lg border bg-card p-3 text-card-foreground">
      <Swatch token={token} />
      <p className="font-medium">{token.name}</p>
      <dl className="grid gap-2">
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground"><T>CSS variable</T></dt>
          <dd>
            <CopyButton label={`variable CSS de ${token.name}`} light={token.cssVar}>
              {token.cssVar}
            </CopyButton>
          </dd>
        </div>
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">OKLCH (tema efectivo)</dt>
          <dd>
            <CopyButton label={`valor OKLCH de ${token.name}`} light={token.light} dark={token.dark}>
              <span className="dark:hidden">{token.light}</span>
              <span className="hidden dark:inline">{token.dark}</span>
            </CopyButton>
          </dd>
        </div>
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground"><T>Tailwind class</T></dt>
          <dd>
            <CopyButton label={`clase de Tailwind ${token.tailwindClass}`} light={token.tailwindClass}>
              {token.tailwindClass}
            </CopyButton>
          </dd>
        </div>
      </dl>
    </li>
  );
}

export function ColorsSection() {
  return (
    <Section
      id="colores"
      title="Colors"
      description="Values come from mt-theme in registry.json for the active theme. Select a variable, value or class to copy it."
    >
      {tokenGroups.map((group) => (
        <div key={group.id} className="grid gap-3">
          <SubHeading>{group.title}</SubHeading>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.tokens.map((token) => (
              <TokenCard key={token.name} token={token} />
            ))}
          </ul>
        </div>
      ))}
    </Section>
  );
}
