# TeamPoints — Development Notes

Technical notes for TeamPoints (v1.0.1, shadcn/ui). The public
README.md is a teacher-facing guide; this file keeps the build
details.

TeamPoints follows the design of ClassTimer+ (the first app in the
Teacher Tools family and Ray's settled design reference) and was
copied from the CalmMeter shadcn project — the family's current
one-screen template, including its short-window compaction thresholds
(the page footer and card footer hide only at ≤560px viewport
height, helper texts at ≤760px) — so the body scroll lock in
`src/index.css` stays in place for this app. Like every app since
2026-12-07, the card header has **no title/description block**: the
header row holds only the how-to and fullscreen icon buttons,
right-aligned. All CalmMeter stage, microphone and challenge logic
was stripped; the shell, chrome and patterns are the template's.

**Icon:** the black & white Teacher Tools icon set lives in
`../icons-bw/`. TeamPoints uses the `trophy` icon as
`public/icon.svg` — its favicon only; there is no brand mark on the
page (same rule as the other apps).

## Stack

- React 19 + Vite 8 + TypeScript
- Tailwind CSS **v4** (via `@tailwindcss/vite`)
- shadcn/ui — `radix-nova` style, `neutral` base colour, CSS
  variables, `lucide` icons (see `components.json`)
- lucide-react icons

All of `src/components/ui/` is the official shadcn component set,
used **verbatim, unmodified** — the same set the template shipped,
including `select.tsx` (copied unchanged from FairPick) and
`slider.tsx`; no component source was hand-written or altered.

## shadcn/ui components used

- **Button** — +1 / +5 / +10 and −1 score buttons, Add team, Reset
  scores (the AlertDialog trigger), Play again, remove-team (ghost
  icon), how-to trigger, fullscreen, footer portfolio link
  (`asChild`)
- **AlertDialog** (`AlertDialogTrigger`, `AlertDialogContent`,
  `AlertDialogHeader`, `AlertDialogTitle`,
  `AlertDialogDescription`, `AlertDialogFooter`,
  `AlertDialogCancel`, `AlertDialogAction`) — the Reset scores
  confirmation ("Reset all scores?", destructive action). Added
  in v1.0.1 with the family rule: decisions in modals.
- **Sonner** (`Toaster` from `ui/sonner`, `toast` from `sonner`)
  — alerts as disappearing bottom-right toasts, mounted once at
  the App root as `<Toaster position="bottom-right" />`. Added in
  v1.0.1 with the same family rule.
- **Card** (`CardHeader`, `CardContent`, `CardFooter`) — the
  one-screen panel holding the controls and the team grid
- **Badge** — "Teacher Tools" eyebrow
- **Select** (`SelectTrigger`, `SelectValue`, `SelectContent`,
  `SelectItem`) — the winning target chooser (Off, 10, 20, 30, 50,
  100)
- **Switch** — the Sound switch (default on, never persisted)
- **Input** — the click-to-rename team name editor
- **Label** — the Winning target and Sound labels
- **Dialog** (`DialogTrigger`, `DialogContent`, `DialogHeader`,
  `DialogTitle`, `DialogDescription`) — How to use
- **Tooltip** (`TooltipProvider`, `Tooltip`, `TooltipTrigger`,
  `TooltipContent`) — fullscreen button tooltip
- **Kbd** — the keyboard hint in the card footer and the How to use
  dialog
- **Separator** — divider inside the How to use dialog
- Installed with the template set but not used by TeamPoints:
  ButtonGroup, Progress, Slider, Toggle, ToggleGroup

Layout is Tailwind utility classes only, mirroring the template:
the page shell is `h-svh` with the card filling the viewport
height; the team grid takes the flexible space (`flex-1 min-h-0`)
and the banner and controls are fixed-height blocks
above it, so state changes never move the layout. The score font
is sized from the grid itself — the grid carries
`[container-type:size]` and the score uses
`clamp(1.75rem, min(13cqh, 20cqw), 6.5rem)` — so the digits shrink
with the cards on short windows instead of overlapping the team
name and buttons (an inline-size container makes `cqh` fall back
to viewport units, which is how the first build overlapped). A
compact tier at ≤700px viewport height (inline target label,
slimmer banner, smaller names and buttons) keeps six teams plus
the champions banner fully inside the card at 1280×600. Team colours are
content, not chrome: each card carries a soft Tailwind tint, a
solid colour strip across the top and the team name in its colour
(red / blue / amber / emerald / purple / teal). No gradients, no
glassmorphism: `src/index.css` is the shadcn-generated theme file
(Geist font as shipped by the preset), unchanged from the template.

## How the board works

- **Teams** — 2 to 6 cards. Defaults are the vanilla four: Red
  Pandas, Blue Whales, Golden Eagles, Green Turtles. New teams take
  the first unused name from the vanilla pool (… Purple Owls,
  Silver Foxes, Orange Tigers, Jade Dragons, then "Team N") and
  the first unused colour, dealt in the order red, blue, amber,
  emerald, purple, teal — so a team's colour matches its name.
  Colours belong to the team, not the slot: removing a team never
  recolours the others.
- **Scoring** — +1 / +5 / +10 and −1 per card; scores clamp at 0
  (−1 at 0 is a no-op). A changed score pops briefly (scale pulse,
  skipped under `prefers-reduced-motion`) and plays a blip.
- **The crown** — a Lucide Crown inline next to the name of every
  team tied at the highest score, shown only while that score is
  above 0. It sits in the name row rather than a row of its own:
  on short screens the cards cannot afford the extra height (an
  earlier layout with its own crown row clipped the score buttons
  at 1280×600 with six teams).
- **Rename** — clicking a name swaps it for an input with the
  current name selected. Enter or blur saves (an empty name keeps
  the old one), Esc cancels.
- **Remove** — the quiet X on each card, rendered only while more
  than two teams remain (the vanilla minimum). No confirmation;
  a toast names the removed team ("{Team} removed.").
- **Reset scores** — a decision, so it opens an AlertDialog
  ("Reset all scores? — Every team's score goes back to 0. Team
  names stay."); only the destructive confirm zeroes every score
  and clears any winner, followed by a "Scores reset." toast.
  (v1.0.0 used a two-step "Sure?" button; replaced in v1.0.1.)

## Winning and the fanfare

- The winner is derived, never stored: with a target set, every
  team at or above it is a winner. The champions banner sits across
  the top of the card content — Trophy icon, "{Team} wins!" (tied
  winners joined with " & ", as in the vanilla) and a Play again
  button that zeroes all scores.
- Scoring continues while the banner shows. The banner clears when
  Play again or Reset scores zeroes the scores, or when the
  winning team's score drops back below the target.
- The fanfare (four rising triangle notes, 523.25 / 659.25 /
  783.99 / 1046.5 Hz — the vanilla run, in the family's WebAudio
  chime style) plays once per winner label, tracked in a ref. It
  never plays on page load: the ref is initialised with the loaded
  board's winner label, so a game that was already won reopens
  with the banner showing but silent. The score blips are the
  vanilla pair: 660 Hz up, 330 Hz down, triangle wave.
- The `AudioContext` is created lazily on the first score tap (a
  user gesture) and only when sound is on; the Sound switch is
  session-only and is never written to storage.

## Behaviour notes

- **Storage key** — `teampoints_state` in localStorage holds
  `{ teams: [{ id, name, score, color }], target }` and is written
  on every change (the vanilla key and promise: scores are still
  there tomorrow). Loads are validated and guarded with try/catch:
  2–6 teams, non-empty names, scores clamped to whole numbers
  ≥ 0, colours from the palette (duplicates re-dealt), target one
  of Off / 10 / 20 / 30 / 50 / 100 — anything else falls back to
  the default board with target 20. The Sound switch is the one
  thing never persisted.
- **Keyboard** — `F` fullscreen only; inert while typing in a
  field (including the rename input), while a dialog is open, or
  from a combobox.
- **Tab title** — "Teacher Tools: TeamPoints" normally;
  "TeamPoints | {Team} wins!" while the champions banner shows.
- Screen-reader `aria-live` announcements on wins, teams added or
  removed, and resets only — never on score changes.
- Alerts are Sonner toasts in the bottom-right corner (~3.5s):
  "{Team} added.", "{Team} removed.", "Scores reset." Until
  v1.0.0 they sat in a reserved feedback line under the controls;
  the line was removed in v1.0.1, so nothing shifts the layout.
- Fullscreen button and a How to use dialog; footer "© 2026 Ray
  Joshua. All rights reserved." linking to the portfolio.

## Run and build

```bash
npm install
npm run dev      # local development
npm run build    # type-check (tsc -b) + production build into dist/
npm run preview  # preview the production build
```

## Cloudflare Pages settings (for the deploy)

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: blank
- Environment variable: `NODE_VERSION=22`
- No server functions are needed — the output is fully static.

## Version

v1.0.1 — see `CHANGELOG.md`.
