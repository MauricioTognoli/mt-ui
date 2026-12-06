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
- Foundations (tokens, contraste, tipografía, espaciado, radios, elevación, movimiento y estados): http://localhost:3000/playground/foundations. Lee los valores de `registry.json` y mide el contraste con `scripts/lib/contrast-pairs.mjs`, el mismo módulo que usa `pnpm test:theme`.
- Los JSON instalables se sirven en `/r/<nombre>.json`. `public/r/` está en `.gitignore`: `pnpm dev` y `pnpm build` lo generan antes de iniciar Next.
- Si editás un componente o `registry.json` con el servidor abierto, corré `pnpm registry:build` para regenerar el JSON (no se regenera solo).

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` | Genera el registry (`predev`) y levanta el servidor de desarrollo |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm theme:generate` | Genera `src/styles/mt-theme.generated.css` desde el item `mt-theme` de `registry.json` |
| `pnpm registry:build` | `theme:generate` y después `shadcn build`, que genera `public/r/*.json` |
| `pnpm test:theme` | Valida estructura, rango sRGB, contraste WCAG 2.2 AA, CSS generado y reglas de los items (`--report` imprime todas las medidas) |
| `pnpm build` | `registry:build`, `test:theme` y después `next build` |
| `pnpm test:site` | Pruebas del sitio de MT UI contra el build de producción (requiere `pnpm build` previo) |
| `pnpm test:consumer` | Instalación real con la CLI en una aplicación externa temporal |
| `pnpm start` | Sirve el build de producción |

## Tema

`registry.json` es la única fuente del tema: el item `mt-theme` (`registry:theme`) define los tokens claros y oscuros, la escala de radios y los mapeos de Tailwind v4. El CSS del sitio (`src/styles/mt-theme.generated.css`, ignorado por Git) se genera desde ahí y `src/app/globals.css` lo importa.

- Para cambiar un valor, editá `cssVars` de `mt-theme` en `registry.json` y corré `pnpm registry:build` (o reiniciá `pnpm dev`). Un clon limpio no necesita pasos previos: `dev` y `build` lo generan.
- La generación es determinista y, si el item es inválido, falla y corta el comando.
- Tokens estándar de shadcn: `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive` (con sus `-foreground`), `border`, `input`, `ring` y `radius`. Los tokens propios llevan prefijo `mt-`: `mt-success`, `mt-warning` y `mt-info` (con `-foreground`).
- `mt-warning` es un relleno con `mt-warning-foreground` encima. No cumple contraste como texto o ícono sobre fondos claros.
- Foco: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`, sin `ring` adicional.

### Cambio de tema en el sitio

El sitio usa `next-themes` solo en la aplicación (`src/components/theme-provider.tsx`, fuera del registry). Los componentes instalables no lo importan ni lo necesitan: solo leen variables CSS, así que funcionan con cualquier mecanismo que aplique la clase `.dark`.

- Preferencias: Claro, Oscuro y Sistema (valor inicial). Se guarda en `localStorage` con la clave `mt-ui-theme`.
- `attribute="class"`: `next-themes` agrega `light` o `dark` a `<html>` con un script en el `<head>`, antes del primer render, y mantiene `color-scheme` sincronizado.
- Con Sistema sigue los cambios del sistema operativo en vivo; con una preferencia manual los ignora.
- `disableTransitionOnChange` está activo para que el cambio sea instantáneo y no se vean transiciones parciales de `transition-colors`.
- `suppressHydrationWarning` está solo en `<html>`, porque el script cambia su clase antes de hidratar. `layout.tsx` sigue siendo Server Component.
- `src/components/theme-switcher.tsx` es un grupo de radios nativos (`fieldset` con `legend`): navegable con Tab y flechas, con la opción elegida marcada y el tema efectivo indicado aparte. Antes de montar no marca ninguna opción y reserva el espacio, así que no hay saltos de layout.

### Instalar el tema (opcional)

```bash
pnpm dlx shadcn@latest add http://localhost:3000/r/mt-theme.json --dry-run
pnpm dlx shadcn@latest add http://localhost:3000/r/mt-theme.json
```

Es una decisión explícita y destructiva: **sobrescribe** los tokens estándar de shadcn que ya existan en el CSS de la app (por ejemplo `--primary` y `--radius`), agrega los que falten y no toca variables ajenas. Reinstalar no cambia nada. `mt-button` y `mt-dialog` no instalan ni modifican tokens: solo usan los de la app que los recibe.

## Tipografía

Geist (sans, variable) y Geist Mono vienen del paquete `geist`, que incluye los archivos `woff2` y los procesa `next/font/local` durante el build. Se sirven desde el mismo origen, sin peticiones a Google y sin red en el build. Exponen `--font-geist-sans` y `--font-geist-mono`, que `globals.css` mapea a `--font-sans` y `--font-mono` en `@theme inline`.

Solo el sitio carga estas fuentes. `mt-button`, `mt-dialog` y `mt-theme` no fijan `font-family`: heredan la de la aplicación que los instala.

| Rol | Clases | Line-height y tracking |
| --- | --- | --- |
| Display | `text-4xl` a `text-6xl font-semibold tracking-tight` | `leading-none` o `leading-tight` |
| Heading 1 | `text-3xl font-semibold tracking-tight` | `leading-tight` |
| Heading 2 | `text-2xl font-semibold tracking-tight` | `leading-tight` |
| Heading 3 | `text-xl font-semibold` | `leading-snug` |
| Heading 4 | `text-lg font-semibold` | `leading-snug` |
| Body | `text-base` | `leading-normal` (el de Tailwind) o `leading-relaxed` en texto largo |
| Body small | `text-sm` | el de Tailwind |
| Label | `text-sm font-medium` | el de Tailwind |
| Caption | `text-xs` | el de Tailwind |
| Code | `font-mono text-sm` | `leading-relaxed` en bloques |

- Pesos: 400 (regular), 500 (medium) y 600 (semibold). No usar otros.
- `tracking-tight` solo desde `text-2xl` hacia arriba; en tamaños menores se deja el tracking por defecto.
- Se usan las utilidades de Tailwind directamente: no hay componentes `Typography`, `Heading` ni `Text`, ni estilos globales sobre `h1`, `p`, etc.

## Movimiento

Convenciones iniciales, con las curvas nativas de Tailwind:

| Uso | Duración | Curva |
| --- | --- | --- |
| Interacciones rápidas (hover, presión) | 100 ms | `ease-in-out` |
| Cambios de estado (default de Tailwind) | 150 ms | `ease-in-out` |
| Entrada de superficies | 200 ms | `ease-out` (`cubic-bezier(0, 0, 0.2, 1)`) |
| Salida de superficies | 150 ms | `ease-in` (`cubic-bezier(0.4, 0, 1, 1)`) |
| Transiciones amplias | 300 ms | `ease-out` |

- Se animan solo `opacity` y las propiedades individuales `scale` y `translate`. Tailwind v4 no usa `transform` para `-translate-*`, así que animar `scale` no pisa el centrado.
- Keyframes y animaciones propias llevan prefijo `mt-` (`mt-dialog-in`, `mt-dialog-out`, `mt-overlay-in`, `mt-overlay-out`).
- Las clases de animación van siempre con `motion-safe:`. Con `prefers-reduced-motion: reduce` no hay animación y Radix desmonta el diálogo de inmediato, sin esperas ni temporizadores.

### Cómo viaja el movimiento con `mt-dialog`

El item `mt-dialog` de `registry.json` declara sus animaciones en dos campos, y es la única definición:

- `cssVars.theme`: `--animate-mt-overlay-in`, `--animate-mt-overlay-out`, `--animate-mt-dialog-in` y `--animate-mt-dialog-out`, que Tailwind convierte en las utilidades `animate-mt-*`.
- `css`: los cuatro `@keyframes mt-*`.

`pnpm theme:generate` copia esos mismos campos al CSS del sitio, y `shadcn add` los agrega al CSS de la app consumidora. No hace falta `mt-theme`, `ThemeProvider`, `tw-animate-css` ni imports manuales.

Al instalar `mt-dialog` la CLI solo agrega esas cuatro variables dentro de `@theme inline` y los cuatro `@keyframes`. No cambia ningún token, no elimina reglas ajenas y reinstalar no duplica nada.

Personalización en la app consumidora:

- Una `--animate-mt-*` propia en `@theme inline` se **conserva** al reinstalar: es la vía soportada para usar otras animaciones (apuntándola a keyframes propios).
- Unos `@keyframes mt-*` propios con el mismo nombre se **reemplazan** por los de MT UI al reinstalar. Los nombres con prefijo `mt-` están reservados.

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

## Pruebas

Cada suite tiene una responsabilidad distinta y no repite a las otras.

| Suite | Qué valida | Necesita |
| --- | --- | --- |
| `pnpm test:theme` | Estática: estructura del tema, rango sRGB, contraste, CSS generado y reglas del registry (animaciones incluidas) | Nada previo |
| `pnpm test:site` | El sitio de MT UI en producción: temas, tipografía, Foundations, responsive y accesibilidad | `pnpm build` previo |
| `pnpm test:consumer` | La instalación con la CLI y el comportamiento de los componentes en aplicaciones externas | Red y navegador; genera el registry salvo `--no-registry-build` |

### Requisitos iniciales

```bash
pnpm install
pnpm exec playwright install chromium
```

El navegador se instala una sola vez por máquina. En Linux, si faltan librerías del sistema, usá `pnpm exec playwright install --with-deps chromium`. Para usar un navegador ya instalado: `MT_UI_BROWSER_CHANNEL=msedge` (o `chrome`).

### Ejecución local

```bash
pnpm build
pnpm test:site
pnpm test:consumer
```

`test:site` no usa `pnpm dev` ni reconstruye: si no existe `.next/BUILD_ID` falla con el mensaje "No hay build de producción". Después de cambiar el sitio, volvé a correr `pnpm build`, porque las pruebas miran el build y no el código fuente. Elige un puerto libre, inicia `next start`, corre Playwright y cierra el servidor al terminar o fallar. Funciona igual en Windows y Linux. Se le pueden pasar argumentos de Playwright: `pnpm test:site -- -g "foundations"`.

Qué cubre `tests/site/`:

- `theme.spec.ts`: primera visita con sistema claro y oscuro, selección manual, persistencia, vuelta a Sistema, cambios del sistema operativo, `color-scheme`, teclado, tema aplicado antes de hidratar (se bloquean los chunks de JavaScript) y ausencia de errores de consola e hidratación.
- `typography.spec.ts`: Geist y Geist Mono cargadas, familia aplicada, pesos 400, 500 y 600 y ninguna petición fuera del origen. No depende de los nombres internos que genera Next.js.
- `foundations.spec.ts`: navegación entre secciones, tokens contra `registry.json` en ambos temas, copiado (variable, valor y clase) con feedback de éxito y de error, tabla de contraste contra `scripts/lib/contrast-pairs.mjs` y demostraciones de movimiento con y sin `prefers-reduced-motion`. Los tokens se leen del DOM y del registry: agregar uno nuevo no rompe la prueba.
- `responsive.spec.ts`: `/`, `/playground` y `/playground/foundations` a 375, 768, 1024 y 1440 px en ambos temas, sin desborde horizontal, con `main` dentro del viewport, diálogo dentro de la pantalla, desplazamiento interno de tablas y código, navegación móvil y una regresión específica del ancho de 722 px.
- `accessibility.spec.ts`: axe (`@axe-core/playwright`) con las etiquetas WCAG 2.0, 2.1 y 2.2 A y AA en las tres rutas y con el diálogo abierto, en ambos temas, más comprobaciones funcionales: idioma, título, jerarquía de encabezados, nombres accesibles, foco visible al tabular y retorno del foco del diálogo.

Las muestras de contraste insuficiente de Foundations (`mt-warning` como texto, un uso no soportado y documentado en la propia página) llevan `data-contrast-sample="unsupported"` y son lo único que se excluye de axe. Una prueba verifica que cada exclusión corresponde a una fila marcada "Uso no soportado" y que, sin la exclusión, axe no reporta contraste en ningún otro elemento. No se desactiva ninguna regla.

Requieren revisión manual, porque axe no las cubre: lectura con lector de pantalla, orden de tabulación con sentido para el usuario, zoom de 200 % y reflujo a 400 %, modo de contraste forzado, calidad de los textos alternativos y de las etiquetas, tamaño de los objetivos táctiles en un dispositivo real y el movimiento percibido.

### Diagnóstico y evidencias

Ante un fallo, Playwright guarda una captura, el `trace.zip` y `error-context.md` de cada prueba fallida. No hay comparaciones de imágenes completas, así que no dependen del sistema operativo.

- `test:site`: `test-results/site/`
- `test:consumer`: `test-results/consumer/`

Ambos directorios están ignorados por Git. Para abrir un trace: `pnpm exec playwright show-trace test-results/site/<prueba>/trace.zip`. Para ejecutar una sola prueba: `pnpm test:site -- -g "texto del título"`.

## Prueba de integración con una consumidora

```bash
pnpm exec playwright install chromium
pnpm test:consumer
```

`playwright install chromium` se ejecuta una sola vez por máquina. En Linux, si faltan librerías del sistema, usá `pnpm exec playwright install --with-deps chromium`. Para usar un navegador ya instalado en lugar del de Playwright: `MT_UI_BROWSER_CHANNEL=msedge` (o `chrome`).

El comando funciona sin `pnpm dev` abierto y en Windows o Linux. Hace lo siguiente:

1. Genera el registry (`pnpm registry:build`; con `--no-registry-build` reutiliza el `public/r/` que dejó `pnpm build`) y sirve `public/r/` con un servidor estático en un puerto libre.
2. Copia `tests/consumer/fixture/` a un directorio temporal, instala dependencias, corre `shadcn init` y `shadcn add` de `mt-button` y `mt-dialog` desde esas URLs, con la versión de `shadcn` fijada en este proyecto.
3. Fase `custom`: reemplaza `--primary` y `--radius` de la consumidora y agrega `--mt-success` y `--brand`; instala los componentes dos veces y comprueba que el CSS de la app no cambió. Compila, sirve y corre `consumer.spec.ts` (formulario con y sin `type`, apertura, foco y cierre del diálogo) y `theme.spec.ts` (foco con outline sólido, también con colores forzados; tema propio respetado; sin `mt-theme` no existen las utilidades de estado).
4. Fase `theme`: `add mt-theme --dry-run` no cambia nada; la instalación real se compara variable por variable (imprime las agregadas y las sobrescritas y falla si toca algo ajeno al item); reinstalar es idempotente. Recompila y comprueba que los tokens claros y oscuros coinciden con `registry.json`, que Tailwind expone `bg-mt-success` y similares, y la escala de radios.
5. Al terminar, aunque falle, cierra los servidores y borra el directorio temporal. Ante cualquier fallo sale con código distinto de cero. `MT_UI_KEEP_TMP=1` conserva el directorio para depurar.

En ambas fases también corre `motion.spec.ts`, que fija las animaciones del diálogo con la API de animaciones del navegador (sin esperas fijas): nombres, duraciones y curvas de entrada y salida, centrado durante la animación, movimiento reducido, superficie `popover` en claro y oscuro, foco, scroll y fondo bloqueados y restaurados, aperturas rápidas, reapertura durante el cierre y ausencia de portales huérfanos o keyframes duplicados. Al final, una fase de conflicto comprueba qué hace la CLI cuando la consumidora ya tiene variables o keyframes con los mismos nombres.

Requiere red: `pnpm install` y la CLI de shadcn consultan sus registries y npm. Tarda alrededor de 2 minutos.

## CI

`.github/workflows/ci.yml` corre un único job en `ubuntu-latest` (timeout de 20 minutos) con Node 22 y la versión de pnpm de `packageManager`. Se dispara en:

- pull requests dirigidos a `main`
- pushes a `main`
- ejecución manual (`workflow_dispatch`)

Pasos, en orden:

1. `pnpm install --frozen-lockfile`
2. `pnpm lint`
3. `pnpm typecheck`
4. `pnpm build`: genera el tema y el registry, corre `test:theme` y compila el sitio. Es la única vez que se hace.
5. `pnpm exec playwright install --with-deps chromium`
6. `pnpm test:site`
7. `pnpm test:consumer --no-registry-build`: reutiliza el registry ya generado.
8. Si algún paso falla, sube como artefacto `playwright-evidence` (7 días) las capturas, los traces y los `error-context.md` de `test-results/site/` y `test-results/consumer/`. No incluye directorios temporales ni el resto del repositorio.

Es el mismo flujo que se usa en desarrollo, así que CI instala `mt-button` y `mt-dialog` con la CLI en la consumidora temporal.

## Agregar el siguiente componente

1. Crear `src/registry/mt-ui/<nombre>.tsx`. Importar utilidades solo desde `@/lib/utils` y usar tokens semánticos de shadcn.
2. Declararlo en `registry.json` (`type: registry:ui`, `dependencies`, `registryDependencies`, `files`).
3. Importarlo desde `@/registry/mt-ui/<nombre>` en `src/app/playground/`.
4. Correr `pnpm lint`, `pnpm typecheck` y `pnpm build`, e instalarlo desde una app aparte para comprobarlo.
