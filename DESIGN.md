---
name: ETHI-CODE
description: Aula de ética y privacidad con identidad institucional y acompañamiento empático.
colors:
  blue: "#1854af"
  deep: "#103d82"
  yellow: "#eec12f"
  ink: "#1a1a1a"
  muted: "#606773"
  line: "#dce1e9"
  canvas: "#f6f7f9"
  white: "#fff"
  success-bg: "#e7f4ed"
  success-text: "#246a46"
typography:
  headline:
    fontFamily: "Montserrat, Arial, sans-serif"
    fontSize: "clamp(26px, 2.7vw, 36px)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Montserrat, Arial, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Montserrat, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Montserrat, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
rounded:
  field: "7px"
  control: "8px"
  surface: "14px"
spacing:
  control-gap: "8px"
  form-gap: "18px"
  grid-gap: "22px"
  panel: "28px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.deep}"
  working-surface:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "{spacing.panel}"
---

# Design System: ETHI-CODE

## Overview

Institutional blue, warm yellow accents, pale canvas and white working surfaces implement the established U2 identity. Montserrat, restrained borders and outline icons keep the classroom legible; ETHI provides empathetic accompaniment. This is a source-code extraction, not a rendered visual approval. No new creative metaphor is imposed.

Sources: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `PRODUCT.md` and `.impeccable/surfaces/aula.md`. Browser render, computed styles and visual accessibility checks remain pending at documentation time.

Key characteristics: clear actions, compact metadata, gently rounded controls, flat working surfaces and localized elevation for floating assistance.

User-provided raster provenance: `public/brand/logo.png` was copied unchanged from `U2/Manual de identidad/imagenes/logo ETHICODE horizontal negro.png`; `public/brand/ethi.png` was copied unchanged from `U2/Manual de identidad/imagenes/ETHI_fondo.png`. Original source directory is in the parent workspace. Preserve these assets and their aspect ratios.

## Colors

### Primary
Institutional blue identifies actions, active navigation, progress and focus; deep blue supplies primary hover feedback.

### Secondary
Warm yellow highlights the continuation action and selected code passages. It is paired with dark text on buttons.

### Neutral
Ink carries headings; muted text carries explanations and metadata. White working surfaces sit above the pale canvas with line-colored borders. These implemented neutrals are not a claim that the brand manual gray is the page background.

Success uses a pale green background and dark green text alongside an explicit status label.

## Typography

Montserrat is bundled at weights 400, 500, 600 and 700; Arial and sans-serif are fallbacks. Headlines use a fluid scale, titles are compact and body copy is restrained. Metadata generally uses 11–13px. Reading text uses 15px with a 1.9 line-height and a maximum measure of 70ch; mobile body text becomes 15px. Numeric progress uses tabular figures. Code and class invitation codes use monospace.

## Layout

Desktop navigation is fixed at 244px, below the 42px demonstration strip; the shell offsets by that width. Main content is centered with a maximum width of 1440px and default padding of 38px 40px 0. Two-column class grids use the grid-gap token. Exercise panels use a 1.1fr/1fr grid with a 32px gap.

At 1200px and below, navigation narrows to 215px and main padding becomes 28px 25px 0. At 900px and below, navigation becomes a dismissible drawer and exercises stack. At 600px and below, grids and forms stack, main padding becomes 26px 18px 0, and the demonstration strip has a 56px minimum height. At 1600px and above, main top padding increases to 50px. Tables and code blocks scroll within their containers.

## Elevation & Depth

Most surfaces use white fill and a one-pixel border without shadows. Shadows distinguish the toast, ETHI trigger/popover and decorative code preview; exact values live in the sidecar. The profile uses a full-height right panel over a translucent scrim. Avoid making every working surface float.

## Shapes

The surface radius groups reading, forms, lists and cards. Controls have a smaller radius; input fields are slightly tighter. Status chips use 5px corners. Avatars and roadmap steps are circular. ETHI's trigger is pill-shaped; its popover uses 16px corners. Icons come from the Lucide outline family.

## Components

Buttons have a minimum height of 44px, a one-pixel border and semibold 14px text. Primary buttons use blue and white; secondary buttons use white with a pale hover fill. Hover translates most buttons up 1px; press restores the position. Disabled buttons use half opacity and no translation. Focus-visible uses a 3px blue outline with a 4px offset.

Inputs, selects and textareas have a 44px minimum height, 11px 12px padding, white fill and a muted blue-gray border. Labels sit above fields; radio options are bordered rows with a pale blue selected fill. No custom invalid-field visual state is established.

Cards and reading panels use bordered white surfaces. Activity lists use divided rows and explicit completion labels. Success badges pair words with color. Navigation uses a pale blue active background with blue bold text; tabs instead use a blue bottom border.

ETHI assistance uses the original mascot, compact explanatory copy and visible controls. Toasts are dark blue with white text and a close button. Progress width transitions for 0.5s; ordinary button feedback lasts 0.18s. Reduced-motion preference removes transitions, animations and the preview rotation.

## Do's and Don'ts

- Do retain the U2 identity, original logo and empathetic ETHI assets.
- Do use visible focus, labeled fields, explicit status text and the existing reduced-motion behavior.
- Do keep long code and tables contained on narrow screens.
- Don't treat this extraction as proof of rendered contrast, layout or keyboard compliance.
- Don't introduce decorative shaders or scroll effects into the working classroom.

## Visualización y accesibilidad del aula
La navegación izquierda incluye opciones de texto 100–200 %, contraste reforzado, espaciado, movimiento reducido y subrayado de enlaces. Se guardan exclusivamente en localStorage, con aviso si no es posible persistirlas. El panel usa dialog nativo para Escape y retorno de foco; no desmonta el cuestionario. La tipografía usa rem. El inicio agrupa continuación y resumen de datos reales del dashboard. En móvil las columnas se apilan y el menú se despliega en el flujo, sin controles invisibles enfocables. Los estados conservan texto además de color.
Estas decisiones no constituyen una certificación WCAG. No hay reproductores audiovisuales integrados en las vistas actuales; los recursos externos requieren comprobar sus subtítulos/transcripciones. El almacenamiento académico y los documentos legales publicados dependen del backend.
