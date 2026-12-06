# MT UI

Componentes accesibles para React y Next.js, escritos en TypeScript con Tailwind CSS v4. Son open code: la CLI de shadcn instala el código fuente en tu app y podés modificarlo.

## Requisitos

- Node.js 22 o superior
- pnpm 10 (versión fijada en `packageManager`)

## Desarrollo local

```bash
pnpm install
pnpm dev
```

- Playground: http://localhost:3000/playground
- Los JSON instalables se sirven en `/r/<nombre>.json`. `public/r/` está en `.gitignore`: `pnpm dev` y `pnpm build` lo generan antes de iniciar Next.
- Si editás un componente o `registry.json` con el servidor abierto, corré `pnpm registry:build` para regenerar el JSON (no se regenera solo).

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` | Genera el registry (`predev`) y levanta el servidor de desarrollo |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm registry:build` | Genera `public/r/*.json` desde `registry.json` con `shadcn build` |
| `pnpm build` | `registry:build` y después `next build` |
| `pnpm start` | Sirve el build de producción |

## Instalar `mt-button` en otra app

En una app Next.js con Tailwind v4:

```bash
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add http://localhost:3000/r/mt-button.json
```

Para que la URL responda, MT UI tiene que estar corriendo (`pnpm dev`, o `pnpm build && pnpm start`). El consumidor previsto es la CLI de shadcn; no se configura CORS para lectura desde navegadores. La CLI crea `components/ui/mt-button.tsx`, instala `class-variance-authority` y reutiliza `lib/utils.ts` (`cn`) del consumidor.

```tsx
import { Button } from "@/components/ui/mt-button";

<Button variant="outline" size="sm" type="submit">Enviar</Button>
```

## Instalar `mt-dialog`

```bash
pnpm dlx shadcn@latest add http://localhost:3000/r/mt-dialog.json
```

Instala `components/ui/mt-dialog.tsx` y la dependencia `@radix-ui/react-dialog`. No requiere `mt-button`; con él se compone usando `asChild`:

```tsx
import { Button } from "@/components/ui/mt-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/mt-dialog";

<Dialog>
  <DialogTrigger asChild>
    <Button variant="outline">Editar nombre</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogTitle>Editar nombre</DialogTitle>
    <DialogDescription>Cambiá el nombre que se muestra.</DialogDescription>
    <DialogClose asChild>
      <Button>Cerrar</Button>
    </DialogClose>
  </DialogContent>
</Dialog>
```

`DialogContent` incluye el portal y el overlay. El foco, Escape y el comportamiento modal los maneja Radix.

## Prueba de integración con una consumidora

```bash
pnpm exec playwright install chromium
pnpm test:consumer
```

`playwright install chromium` se ejecuta una sola vez por máquina. En Linux, si faltan librerías del sistema, usá `pnpm exec playwright install --with-deps chromium`. Para usar un navegador ya instalado en lugar del de Playwright: `MT_UI_BROWSER_CHANNEL=msedge` (o `chrome`).

El comando funciona sin `pnpm dev` abierto y en Windows o Linux. Hace lo siguiente:

1. Genera el registry (`pnpm registry:build`) y sirve `public/r/` con un servidor estático en un puerto libre.
2. Copia `tests/consumer/fixture/` a un directorio temporal, instala dependencias, corre `shadcn init` y `shadcn add` de `mt-button` y `mt-dialog` desde esas URLs, con la versión de `shadcn` fijada en este proyecto.
3. Compila la consumidora, la sirve y ejecuta `tests/consumer/consumer.spec.ts` con Playwright: envío de formulario con y sin `type`, y apertura, foco y cierre del diálogo por teclado.
4. Al terminar, aunque falle, cierra los servidores y borra el directorio temporal. Ante cualquier fallo sale con código distinto de cero. `MT_UI_KEEP_TMP=1` conserva el directorio para depurar.

Requiere red: `pnpm install` y la CLI de shadcn consultan sus registries y npm. Tarda alrededor de 2 minutos.

## CI

`.github/workflows/ci.yml` corre un único job en `ubuntu-latest` (timeout de 20 minutos) con Node 22 y la versión de pnpm de `packageManager`. Se dispara en:

- pull requests dirigidos a `main`
- pushes a `main`
- ejecución manual (`workflow_dispatch`)

Comandos, en orden: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm exec playwright install --with-deps chromium` y `pnpm test:consumer`. Es el mismo flujo que se usa en desarrollo, así que CI instala `mt-button` y `mt-dialog` con la CLI en la consumidora temporal.

## Agregar el siguiente componente

1. Crear `src/registry/mt-ui/<nombre>.tsx`. Importar utilidades solo desde `@/lib/utils` y usar tokens semánticos de shadcn.
2. Declararlo en `registry.json` (`type: registry:ui`, `dependencies`, `registryDependencies`, `files`).
3. Importarlo desde `@/registry/mt-ui/<nombre>` en `src/app/playground/`.
4. Correr `pnpm lint`, `pnpm typecheck` y `pnpm build`, e instalarlo desde una app aparte para comprobarlo.
