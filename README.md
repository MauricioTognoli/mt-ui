# MT UI

Componentes accesibles para React y Next.js, escritos en TypeScript con Tailwind CSS v4. Son open code: la CLI de shadcn instala el código fuente en tu app y podés modificarlo.

## Requisitos

- Node.js 22.18 o superior. `test:catalog` importa módulos `.ts` con la eliminación de tipos de Node, que viene activada desde 22.18.0 (con 22.17 falla al cargarlos; el script avisa y se detiene). CI usa `node-version: 22`, que resuelve a la última 22.x
- pnpm 10 (versión fijada en `packageManager`)

## Desarrollo local

```bash
pnpm install
pnpm dev
```

- Catálogo: http://localhost:3000/components y http://localhost:3000/blocks
- Playground: http://localhost:3000/playground
- Foundations (tokens, contraste, tipografía, espaciado, radios, elevación, movimiento y estados): http://localhost:3000/playground/foundations. Lee los valores de `registry.json` y mide el contraste con `scripts/lib/contrast-pairs.mjs`, el mismo módulo que usa `pnpm test:theme`.
- Los JSON instalables se sirven en `/r/<nombre>.json`. `public/r/` está en `.gitignore`: `pnpm dev` y `pnpm build` lo generan antes de iniciar Next.
- Si editás un componente o `registry.json` con el servidor abierto, corré `pnpm registry:build` para regenerar el JSON (no se regenera solo).

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` | Genera el registry (`predev`) y levanta el servidor de desarrollo |
| `pnpm lint` | Genera el catálogo (`prelint`) y corre ESLint |
| `pnpm typecheck` | Genera el catálogo (`pretypecheck`) y corre `tsc --noEmit` |
| `pnpm catalog:generate` | Valida el catálogo y escribe `src/catalog/generated/` (solo reescribe si cambió algo) |
| `pnpm theme:generate` | Genera `src/styles/mt-theme.generated.css` desde el item `mt-theme` de `registry.json` |
| `pnpm registry:build` | `catalog:generate`, `theme:generate` y `scripts/build-registry.mjs`: arma el registry público sin borradores, corre `shadcn build` sobre él y elimina artefactos obsoletos de `public/r/` y genera documentación para agentes |
| `pnpm test:catalog` | Integridad del catálogo, reglas con pruebas negativas, protección de borradores y consistencia de lo generado (`--no-drafts` exige un manifiesto de producción) |
| `pnpm test:theme` | Valida estructura, rango sRGB, contraste WCAG 2.2 AA, CSS generado y reglas de los items (`--report` imprime todas las medidas) |
| `pnpm build` | `registry:build`, `test:theme`, `test:catalog --no-drafts` y después `next build` |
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

Para que la URL responda, MT UI tiene que estar corriendo (`pnpm dev`, o `pnpm build && pnpm start`). La CLI de shadcn instala el código. Los JSON públicos admiten también lectura CORS sin credenciales. La CLI crea `components/ui/mt-button.tsx`, instala `class-variance-authority` y reutiliza `lib/utils.ts` (`cn`) del consumidor.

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

## Catálogo

El catálogo describe cada componente para el sitio (categorías, ejemplos, estado, fechas) sin duplicar lo que ya dice `registry.json`.

| Qué | Dónde | Quién manda |
| --- | --- | --- |
| Código instalable, nombre, título, descripción, dependencias, archivos y CSS | `registry.json` y `src/registry/mt-ui/` | El registry |
| Estado, categorías, etiquetas, fecha, destacado, ejemplos, relacionados y SEO | `src/catalog/items/<nombre>/item.json` | La carpeta del catálogo, con el mismo nombre que el item del registry |
| Categorías | `src/catalog/categories.json` | Lista cerrada: id, título en inglés, descripción y orden |
| Ejemplos | `src/catalog/items/<nombre>/examples/<id>.tsx` | Importan el código canónico de `src/registry/mt-ui/` y exportan el componente por defecto |
| Manifiesto | `src/catalog/generated/catalog.ts` y `examples.ts` | Generado, ignorado por Git |

Datos derivados (no se escriben): `kind` (`registry:block` es `block`; `ui` y `component` son `component`), `slug` (nombre sin `mt-`, con `slug` opcional en `item.json`; único dentro de su tipo), título, descripción, dependencias (separadas en externas, locales y de shadcn como `utils`), archivos con `type` y `target`, y rasgos técnicos (`animated`, `customCss`, `multiFile`). "Nuevo" tampoco se guarda: `isNewItem(publishedAt, fechaDeReferencia)` de `src/catalog/lib/is-new.ts` es determinista y usa una ventana de 30 días; como en un build estático la fecha de referencia es la del build, la insignia sigue vigente hasta el próximo despliegue.

Estados: `draft` (no sale en producción), `experimental` y `published` (públicos e instalables). Los públicos exigen `defaultExample` y al menos un ejemplo. `publishedAt` (`YYYY-MM-DD`) se reserva para la fecha real de lanzamiento público: es opcional (sin él, `isNewItem` devuelve `false` y el catálogo emite un aviso), pero si existe debe ser una fecha válida y no futura.

### Rutas

Cada item público obtiene su página sin crear rutas a mano: `generateStaticParams` sale del manifiesto y `dynamicParams = false` hace que cualquier otro slug devuelva 404.

| Ruta | Render | Contenido |
| --- | --- | --- |
| `/components`, `/blocks` | Estática | Listado con filtro por categoría. `/blocks` muestra un estado vacío mientras no haya bloques |
| `/components/[slug]`, `/blocks/[slug]` | Estática (SSG) | Título, descripción, categoría, etiquetas, ID del registry, dependencias, ejemplos, relacionados y anterior/siguiente |

- El filtro vive en la URL (`/components?category=forms`). La página se prerenderiza completa y un único componente cliente (`catalog-list.tsx`) lee `useSearchParams` dentro de `Suspense` y filtra; el HTML inicial ya trae todos los items. Una categoría inexistente o sin contenido muestra "sin resultados" y un enlace para limpiar el filtro. Si el parámetro se repite, vale el primero.
- Solo se ofrecen categorías con contenido, contando las principales y las secundarias. Cada item aparece una vez.
- El orden de listados y de anterior/siguiente es determinista: orden de la categoría principal, título en inglés y `id`. No depende de `publishedAt`.
- Los borradores no existen en el manifiesto de producción. Además, `queries.ts` los oculta cuando `NODE_ENV` es `production`; con `MT_UI_DRAFTS=1 pnpm dev` se pueden ver solo en desarrollo.
- Los metadatos salen del catálogo (título sin el prefijo "MT ", descripción y los overrides de `seo`). La URL canónica y `og:url` solo se emiten si `MT_UI_SITE_URL` está definida al compilar; sin ella no hay URLs absolutas.
- La insignia "New" y la fecha de publicación solo aparecen si existe `publishedAt`. La fecha de referencia es la del build.
- El catálogo público está en inglés (`lang="en"` en su layout); el resto del sitio conserva el español.

### Buscador e índice del catálogo

Abrí **Buscar** o **Search** desde la portada, el playground, Foundations o cualquier página del catálogo. Usá Ctrl + K o ⌘ + K, elegí con ↑ y ↓, confirmá con Enter o cerrá con Esc. Si hay un diálogo de ejemplo abierto, cerralo antes de abrir el buscador.

La búsqueda es local. Combina palabras de títulos, identificadores, descripciones, etiquetas y categorías sin distinguir mayúsculas ni acentos. Prioriza coincidencias de título y también permite ir a categorías y secciones. Usa el mismo catálogo visible que las fichas.

El índice lateral aparece como **Browse library** en pantallas chicas. Cada ficha se lista bajo su categoría principal. Los enlaces de categoría respetan los filtros por URL, incluidas las categorías secundarias. El índice marca la ruta o categoría actual también al usar atrás y adelante.

### Probar e instalar desde la ficha

En `/components/button` y `/components/dialog`, elegí un ejemplo y alterná entre **Preview** y **Code**. La vista previa usa el módulo TSX del ejemplo. El código copiable adapta sus imports a `@/components/ui`. Si cambiaste el alias en tu proyecto, ajustá los imports.

En **Installation**, elegí pnpm, npm, Yarn moderno o Bun. Ejecutá el comando desde una app con Tailwind CSS v4 y shadcn inicializado. Las URLs usan la base pública del registry o el origen abierto si no hay dominio configurado. La máquina que ejecuta la CLI debe poder acceder a ese servidor. Dialog ofrece el ejemplo completo con Button y una opción para instalar solo Dialog.

Para instalar a mano, abrí **Manual installation for this example**. Copiá las dependencias y los archivos indicados y agregá el CSS de animaciones cuando aparezca. Se reutiliza el helper `cn` de shadcn. El tema es opcional.

Los ejemplos de estos componentes importan los módulos desde `@/registry/mt-ui/<id>`. Esos imports determinan los componentes adicionales del comando de instalación. Al cambiar animaciones, regenerá el registry para actualizar también `src/catalog/generated/component-styles.json`. Para probar el circuito sobre un build actualizado, ejecutá `pnpm test:site examples.spec.ts --workers=1`.

### Documentación para agentes de IA

Los agentes pueden consultar estos recursos de texto sin renderizar la interfaz. El contenido sigue el idioma inglés del catálogo.

| Ruta | Contenido |
| --- | --- |
| `/llms.txt` | Índice breve con enlaces a las guías públicas y al tema opcional |
| `/llms-full.txt` | Referencia completa con instalación, ejemplos TSX y las guías disponibles |
| `/llms/<id>.md` | Guía individual por ID del registry, por ejemplo `/llms/mt-dialog.md` |

Para integrar un componente, consultá el índice, elegí una guía y verificá el JSON del registry enlazado. El comando básico instala solo el componente. Algunos ejemplos requieren otros archivos y muestran su propio comando. El ejemplo predeterminado de Dialog usa Button y el controlado usa botones nativos.

`pnpm registry:build` ejecuta `pnpm llms:generate` al terminar. Esto incluye `pnpm dev` y `pnpm build`. Si editás el catálogo con el servidor abierto, volvé a ejecutar `pnpm registry:build`. Para actualizar únicamente los textos, usá `pnpm llms:generate`. Los archivos en `public/llms/` y los dos índices se generan localmente y no se versionan.

- El catálogo público aporta título, estado, categorías y ejemplos. `src/catalog/guides.ts` comparte propiedades, configuración, variantes, uso y accesibilidad con la web. Los archivos TSX originales aportan el código con los imports adaptados a la app consumidora. El registry aporta dependencias y CSS.
- Los borradores se excluyen incluso con `MT_UI_DRAFTS=1`. Al retirar un componente se elimina su guía generada. Los documentos manuales sin la marca del generador se conservan si no ocupan una ruta generada.
- En producción configurá `MT_UI_SITE_URL` y, para un registry independiente, `MT_UI_REGISTRY_URL`. Sin dominio, los enlaces parten de la raíz del sitio. Para ejecutar los ejemplos de shell en ese caso, exportá `MT_UI_ORIGIN` con el origen real del servidor sin barra final.
- `pnpm test:llms` comprueba los archivos contra las fuentes y los JSON generados. Se ejecuta en el build. `pnpm test:site llms.spec.ts` verifica el acceso HTTP tras compilar.

### Playground configurable

En `/components/button#examples` o `/components/dialog#examples`, elegí **Playground**. La vista previa y el JSX se actualizan juntos. **Copy JSX** copia un componente completo para pegar en un archivo `.tsx` con el alias por defecto de shadcn. Los textos se tratan como datos, incluso si contienen llaves o etiquetas.

- **Button** permite cambiar el texto, `variant`, `size`, `type` y `disabled`. Para probar un envío real usá el ejemplo Form actions.
- **Dialog** permite editar el disparador, título, descripción y cierre. **Controlled state** agrega estado de React. Al desactivar **Use MT Button**, el código, el comando y la instalación manual pasan a usar únicamente Dialog. Dejar la descripción vacía omite la referencia accesible a esa descripción.
- **Preview** y **Code** vuelven a los ejemplos predefinidos. Al regresar a **Playground** se recuperan los cambios de esa ficha hasta recargarla o salir. **Reset settings** restaura los valores iniciales.

Para verificar el configurador sobre el build de producción, ejecutá `pnpm test:site playground-config.spec.ts`.

### Guías de Button y Dialog

El índice **On this page** enlaza a ejemplos, instalación, configuración, propiedades, variantes, uso y accesibilidad. Podés compartir una sección con su fragmento de URL, por ejemplo `/components/button#properties` o `/components/dialog#accessibility`. Las guías están en `src/components/catalog/component-guide.tsx`.

- **Button → Form actions** muestra el envío de un formulario con Enter, el estado deshabilitado y una acción secundaria que limpia el campo sin enviar.
- **Dialog → Controlled** usa `open` y `onOpenChange` con botones nativos. Solo necesita `mt-dialog`. Permite validar, aplicar o descartar cambios. El ejemplo **Default** usa el estado interno y compone los controles con `mt-button`.

Los dos ejemplos guardan el valor solo en la vista previa. Para probar las secciones, la instalación seleccionada, la validación y el recorrido del foco, ejecutá `pnpm test:site guides.spec.ts` después de `pnpm build`.

### Generación

- `pnpm catalog:generate` valida los datos y escribe el manifiesto. Si hay errores no escribe nada; si no hay cambios, tampoco toca los archivos.
- `lint`, `typecheck`, `dev` y `build` lo ejecutan solos, así que un clon limpio no necesita pasos previos.
- Para trabajar con un borrador en el sitio: `MT_UI_DRAFTS=1 pnpm dev` (PowerShell: `$env:MT_UI_DRAFTS = "1"; pnpm dev`). Eso agrega los borradores al manifiesto y a su CSS; nunca a `public/r/`. Volvé a generar sin la variable para recuperar el estado de producción.

### Protección de borradores

`registry:build` no modifica `registry.json`: escribe una representación filtrada en `src/catalog/generated/registry.public.json`, la compila con `shadcn build` y borra de `public/r/` los JSON de items que dejaron de ser públicos o se retiraron (solo los que conoce; no toca archivos ajenos). Los borradores tampoco entran al manifiesto de producción ni al CSS del sitio, no pueden ser dependencia ni referencia editorial de un item público, y `test:catalog` lo comprueba sobre los artefactos reales.

### Configuración para producción

- `MT_UI_SITE_URL`: origen público del sitio (el previsto es `https://ui.mtprojects.net`, aún sin confirmar ni configurar). Define el `homepage` del registry público; sin ella vale `/`. Debe ser una URL `http(s)` absoluta; se normaliza sin barra final.
- `MT_UI_REGISTRY_URL`: URL base donde se sirve `public/r`. Si no se define y existe `MT_UI_SITE_URL`, vale `<MT_UI_SITE_URL>/r`.
- El dominio no está en el código ni en los componentes: solo se lee de esas variables. En desarrollo no hace falta nada; en pruebas con puertos dinámicos se pasa el origen local por la variable.
- Las dependencias entre items propios se escriben por nombre en `registry.json`; al publicar se convierten en URLs absolutas con la URL base del registry (verificado con la CLI). Si algún item público las necesita y no hay URL base, el build falla. Un namespace `@mt-ui` queda como opción futura: exigiría que la consumidora lo configure en `components.json`.
- `test:catalog` comprueba que `public/r` no contenga URLs locales; no uses un origen local en builds de distribución.

### Reglas para componentes con varias piezas

- Un item de varios archivos debe declarar `target` en cada archivo; sin él la CLI los aplana en una sola carpeta.
- Un item que usa otro item propio lo importa con ruta relativa (`./mt-button`) y lo declara en `registryDependencies`. Los imports `@/registry/...` están prohibidos: la CLI los reescribe a una ruta que la consumidora no tiene.

## Pruebas

Cada suite tiene una responsabilidad distinta y no repite a las otras.

| Suite | Qué valida | Necesita |
| --- | --- | --- |
| `pnpm test:theme` | Estática: estructura del tema, rango sRGB, contraste, CSS generado y reglas del registry (animaciones incluidas) | Nada previo |
| `pnpm test:catalog` | Estática: datos del catálogo, reglas de integridad (con casos negativos), borradores fuera de los artefactos públicos, manifiesto al día y funciones puras de consulta, rutas y metadatos | Nada previo (revisa `public/r/` si existe) |
| `pnpm test:site` | El sitio de MT UI en producción: catálogo, temas, tipografía, Foundations, responsive y accesibilidad | `pnpm build` previo |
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
pnpm test:consumer:vite
```

`test:site` pasa el origen local a Playwright con `MT_UI_TEST_BASE_URL` (no confundir con `MT_UI_SITE_URL`, que es configuración pública de build). Si `MT_UI_SITE_URL` está definida, las pruebas esperan la URL canónica exacta. No usa `pnpm dev` ni reconstruye: si no existe `.next/BUILD_ID` falla con el mensaje "No hay build de producción". Después de cambiar el sitio, volvé a correr `pnpm build`, porque las pruebas miran el build y no el código fuente. Elige un puerto libre, inicia `next start`, corre Playwright y cierra el servidor al terminar o fallar. Funciona igual en Windows y Linux. Se le pueden pasar argumentos de Playwright: `pnpm test:site -- -g "foundations"`.

Qué cubre `tests/site/`:

- `catalog.spec.ts`: listados y páginas individuales contra el manifiesto (se recorren todos los items, sin una prueba por componente), filtros por URL, historial, categorías inexistentes, estado vacío de Blocks, breadcrumbs, anterior y siguiente, enlaces internos, metadatos, 404 (incluidos borradores y slugs de otro tipo) y temas.
- `theme.spec.ts`: primera visita con sistema claro y oscuro, selección manual, persistencia, vuelta a Sistema, cambios del sistema operativo, `color-scheme`, teclado, tema aplicado antes de hidratar (se bloquean los chunks de JavaScript) y ausencia de errores de consola e hidratación.
- `typography.spec.ts`: Geist y Geist Mono cargadas, familia aplicada, pesos 400, 500 y 600 y ninguna petición fuera del origen. No depende de los nombres internos que genera Next.js.
- `foundations.spec.ts`: navegación entre secciones, tokens contra `registry.json` en ambos temas, copiado (variable, valor y clase) con feedback de éxito y de error, tabla de contraste contra `scripts/lib/contrast-pairs.mjs` y demostraciones de movimiento con y sin `prefers-reduced-motion`. Los tokens se leen del DOM y del registry: agregar uno nuevo no rompe la prueba.
- `responsive.spec.ts`: las rutas del sitio y del catálogo (listados, listado filtrado y, por tipo, el primer y el último item) a 375, 768, 1024 y 1440 px en ambos temas, sin desborde horizontal, con `main` dentro del viewport, diálogo dentro de la pantalla, desplazamiento interno de tablas y código, navegación móvil y una regresión específica del ancho de 722 px.
- `accessibility.spec.ts`: axe (`@axe-core/playwright`) con las etiquetas WCAG 2.0, 2.1 y 2.2 A y AA en todas esas rutas y con el diálogo abierto, en ambos temas, más comprobaciones funcionales: idioma, título, jerarquía de encabezados, nombres accesibles, foco visible al tabular y retorno del foco del diálogo.

Las muestras de contraste insuficiente de Foundations (`mt-warning` como texto, un uso no soportado y documentado en la propia página) llevan `data-contrast-sample="unsupported"` y son lo único que se excluye de axe. Una prueba verifica que cada exclusión corresponde a una fila marcada "Uso no soportado" y que, sin la exclusión, axe no reporta contraste en ningún otro elemento. No se desactiva ninguna regla.

Requieren revisión manual, porque axe no las cubre: lectura con lector de pantalla, orden de tabulación con sentido para el usuario, zoom de 200 % y reflujo a 400 %, modo de contraste forzado, calidad de los textos alternativos y de las etiquetas, tamaño de los objetivos táctiles en un dispositivo real y el movimiento percibido.

### Diagnóstico y evidencias

Ante un fallo, Playwright guarda una captura, el `trace.zip` y `error-context.md` de cada prueba fallida. No hay comparaciones de imágenes completas, así que no dependen del sistema operativo.

- `test:site`: `test-results/site/`
- `test:consumer` y `test:consumer:vite` guardan evidencias en `test-results/consumer/<next|vite>/<custom|theme>/`.

Ambos directorios están ignorados por Git. Para abrir un trace: `pnpm exec playwright show-trace test-results/site/<prueba>/trace.zip`. Para ejecutar una sola prueba: `pnpm test:site -- -g "texto del título"`.

## Compatibilidad con aplicaciones externas

Las dos pruebas instalan el código desde el registry HTTP en aplicaciones temporales fuera del repositorio. Comparten el formulario, el diálogo, la configuración de PostCSS y los casos de Playwright en Chromium.

| Comando | Aplicación de producción | Gestor en la app |
| --- | --- | --- |
| `pnpm test:consumer` | Next.js 16.4.6 App Router con React 19.3.1 | pnpm 10 |
| `pnpm test:consumer:vite` | Vite 8.4.4 con React 19.3.1 y StrictMode | npm |

Ambas usan TypeScript 5.9.3 en modo estricto y Tailwind CSS 4.3.5. Next entrega el contenido en el HTML inicial y luego hidrata React. Vite entrega un contenedor vacío y lo monta en el cliente con `createRoot`. La prueba verifica estas diferencias y vigila errores del navegador al recargar y abrir el diálogo. La matriz cubre estas versiones, sin extrapolar a otras versiones mayores o motores de navegador.

Para correr la matriz local con un único build del registry, usá `pnpm registry:build` seguido de cada comando con `--no-registry-build`. Para probar una sola integración desde cero, elegí uno de los comandos siguientes.

```bash
pnpm exec playwright install chromium
pnpm test:consumer
pnpm test:consumer:vite
```

`playwright install chromium` se ejecuta una sola vez por máquina. En Linux, si faltan librerías del sistema, usá `pnpm exec playwright install --with-deps chromium`. Para usar un navegador ya instalado en lugar del de Playwright: `MT_UI_BROWSER_CHANNEL=msedge` (o `chrome`).

El comando funciona sin `pnpm dev` abierto y en Windows o Linux. Hace lo siguiente:

1. Genera el registry (`pnpm registry:build`; con `--no-registry-build` reutiliza el `public/r/` que dejó `pnpm build`) y sirve `public/r/` con un servidor estático en un puerto libre.
2. Prepara un directorio temporal con `tests/consumer/fixture/` para Next.js o `tests/consumer/vite/` más la página, CSS y PostCSS compartidos para Vite, instala dependencias, corre `shadcn init` y `shadcn add` de `mt-button` y `mt-dialog` desde esas URLs, con la versión de `shadcn` fijada en este proyecto.
3. Fase `custom`: reemplaza `--primary` y `--radius` de la consumidora y agrega `--mt-success` y `--brand`; instala los componentes dos veces y comprueba que el CSS de la app no cambió. Compila, sirve y corre `consumer.spec.ts` (formulario con y sin `type`, apertura, foco y cierre del diálogo) y `theme.spec.ts` (foco con outline sólido, también con colores forzados; tema propio respetado; sin `mt-theme` no existen las utilidades de estado).
4. Fase `theme`: `add mt-theme --dry-run` no cambia nada; la instalación real se compara variable por variable (imprime las agregadas y las sobrescritas y falla si toca algo ajeno al item); reinstalar es idempotente. Recompila y comprueba que los tokens claros y oscuros coinciden con `registry.json`, que Tailwind expone `bg-mt-success` y similares, y la escala de radios.
5. Al terminar, aunque falle, cierra los servidores y borra el directorio temporal. Ante cualquier fallo sale con código distinto de cero. `MT_UI_KEEP_TMP=1` conserva el directorio para depurar.

En ambas fases también corre `motion.spec.ts`, que fija las animaciones del diálogo con la API de animaciones del navegador (sin esperas fijas): nombres, duraciones y curvas de entrada y salida, centrado durante la animación, movimiento reducido, superficie `popover` en claro y oscuro, foco, scroll y fondo bloqueados y restaurados, aperturas rápidas, reapertura durante el cierre y ausencia de portales huérfanos o keyframes duplicados. Al final, una fase de conflicto comprueba qué hace la CLI cuando la consumidora ya tiene variables o keyframes con los mismos nombres.

La instalación requiere red para descargar paquetes con pnpm o npm y consultar los registries de shadcn. El tiempo depende de la red y la caché local.

## Publicación en Vercel

`vercel.json` prepara Next.js con `pnpm install --frozen-lockfile` y `pnpm build`. Usá como raíz el repositorio y una versión compatible con Node 22.18 o superior. El build genera los JSON y la documentación antes de compilar. No hace falta versionar los archivos generados.

### Configuración por entorno

- **Producción.** Definí `MT_UI_SITE_URL` en las variables de Production del proyecto con el origen HTTPS definitivo, sin subruta, credenciales, parámetros ni fragmentos. El registry se sirve en `/r` del mismo dominio. No hay un dominio predeterminado.
- **Registry separado.** Solo si existe un alojamiento independiente, definí `MT_UI_REGISTRY_URL` con la base HTTPS completa. Publicá allí el contenido de `public/r/`, incluidas las dependencias y `registry.json`, con las mismas cabeceras de lectura. Cambiar la variable solo modifica los enlaces. No copia archivos al CDN.
- **Preview.** Dejá ambas variables sin definir para probar los comandos contra el propio despliegue. Con `VERCEL_ENV=preview` el sitio indica `noindex` y no anuncia URLs en el sitemap, incluso si se configuró el dominio. Estas directivas no restringen el acceso a los archivos.
- **Local y CI.** Exportá las variables en el entorno del proceso antes de ejecutar pnpm. Los scripts que generan el registry y los textos se ejecutan antes de Next y no cargan automáticamente sus archivos `.env`. Conservá las mismas variables al ejecutar las pruebas del build. Reconstruí al cambiarlas.

### SEO y distribución

La portada contiene datos estructurados WebSite. La portada y el catálogo usan URL canónica, Open Graph y tarjeta de resumen de Twitter. Los filtros apuntan al listado sin parámetros. El sitemap incluye la portada, las secciones con contenido y las fichas públicas. El playground y las listas vacías quedan fuera. Sin origen HTTPS público, el sitio indica `noindex`.

El índice del registry está en `/r/registry.json`. Cada item se instala desde `/r/<id>.json`. Los JSON, `/llms.txt`, `/llms-full.txt` y las guías `/llms/*.md` permiten lectura CORS desde cualquier origen, solicitan revalidación de caché y llevan `X-Robots-Tag: noindex`. Sus rutas estables sirven la última publicación y no fijan una versión histórica.

### Verificación de una publicación

1. Revisá `CHANGELOG.md`, la rama y el commit. Al lanzar una versión registrá la fecha y los cambios. Usá `publishedAt` solo cuando un componente tenga una fecha de lanzamiento real.
2. Ejecutá la CI. Las pruebas de publicación usan dominios de ejemplo y un servidor local. Este workflow no publica en Vercel.
3. En el despliegue de producción confirmá que el dominio elegido sirve el sitio sin autenticación. Desde el mismo commit, con las variables de producción exportadas y Chromium instalado, ejecutá `pnpm check:published`. Consulta las rutas públicas, las canónicas, el sitemap, los comandos, las guías y los JSON sin escribir en el sitio.
4. Probá el comando de instalación de una ficha en una aplicación de prueba. Para volver atrás, restaurá el despliegue anterior y, si corresponde, la copia del registry externo del mismo commit. Verificá de nuevo las URLs.

## CI

`.github/workflows/ci.yml` corre un único job en `ubuntu-latest` (timeout de 20 minutos) con Node 22 y la versión de pnpm de `packageManager`. Se dispara en:

- pull requests dirigidos a `main`
- pushes a `main`
- ejecución manual (`workflow_dispatch`)

Pasos, en orden:

1. `pnpm install --frozen-lockfile`
2. `pnpm lint`
3. `pnpm typecheck`
4. `pnpm build`: genera el catálogo, el tema y el registry público, corre `test:theme`, `test:catalog --no-drafts` y `test:llms` y compila el sitio. Usa la configuración local sin dominio.
5. `pnpm exec playwright install --with-deps chromium`
6. `pnpm test:site`
7. `pnpm test:consumer --no-registry-build`: reutiliza el registry ya generado.
8. `pnpm test:consumer:vite --no-registry-build` prueba la aplicación React sin Next.js.
9. Repite el build con dominios simulados para el sitio y el registry y valida los metadatos, las cabeceras y los comandos.
10. Si algún paso falla, sube como artefacto `playwright-evidence` (7 días) las capturas, los traces y los `error-context.md` de `test-results/site/` y `test-results/consumer/`. No incluye directorios temporales ni el resto del repositorio.

Es el mismo flujo que se usa en desarrollo, así que CI instala `mt-button` y `mt-dialog` con la CLI en la consumidora temporal.

## Agregar el siguiente componente

1. Crear `src/registry/mt-ui/<nombre>.tsx`. Importar utilidades solo desde `@/lib/utils` y usar tokens semánticos de shadcn.
2. Declararlo en `registry.json` (`type: registry:ui`, `title`, `description`, `dependencies`, `registryDependencies`, `files`).
3. Crear `src/catalog/items/<nombre>/item.json` (empezá con `"status": "draft"`) y `examples/default.tsx`.
4. Correr `pnpm lint`, `pnpm typecheck` y `pnpm build`, e instalarlo desde una app aparte para comprobarlo.
5. Para publicarlo, pasar `status` a `published`; al lanzarlo públicamente, fijar `publishedAt` con la fecha real.
