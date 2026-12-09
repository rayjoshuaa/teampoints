import { useCallback, useEffect, useRef, useState } from "react"
import {
  Crown,
  Info,
  Maximize,
  Plus,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react"

import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Toaster } from "@/components/ui/sonner"
import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const STORAGE_KEY = "teampoints_state"
const MIN_TEAMS = 2
const MAX_TEAMS = 6
const TARGET_OPTIONS = [0, 10, 20, 30, 50, 100]

// The vanilla name pool, in order — new teams take the first name
// that is not already on the board.
const NAME_POOL = [
  "Red Pandas",
  "Blue Whales",
  "Golden Eagles",
  "Green Turtles",
  "Purple Owls",
  "Silver Foxes",
  "Orange Tigers",
  "Jade Dragons",
]

type ColorKey = "red" | "blue" | "amber" | "emerald" | "purple" | "teal"

// Colours are dealt in this order, so the default four teams land on
// red, blue, amber and emerald — matching their names.
const COLOR_ORDER: ColorKey[] = [
  "red",
  "blue",
  "amber",
  "emerald",
  "purple",
  "teal",
]

const COLORS: Record<ColorKey, { strip: string; tint: string; name: string }> =
  {
    red: {
      strip: "bg-red-500",
      tint: "bg-red-500/[0.07]",
      name: "text-red-700",
    },
    blue: {
      strip: "bg-blue-500",
      tint: "bg-blue-500/[0.07]",
      name: "text-blue-700",
    },
    amber: {
      strip: "bg-amber-500",
      tint: "bg-amber-500/[0.10]",
      name: "text-amber-700",
    },
    emerald: {
      strip: "bg-emerald-500",
      tint: "bg-emerald-500/[0.07]",
      name: "text-emerald-700",
    },
    purple: {
      strip: "bg-purple-500",
      tint: "bg-purple-500/[0.07]",
      name: "text-purple-700",
    },
    teal: {
      strip: "bg-teal-500",
      tint: "bg-teal-500/[0.07]",
      name: "text-teal-700",
    },
  }

interface Team {
  id: string
  name: string
  score: number
  color: ColorKey
}

interface SavedState {
  teams: Team[]
  target: number
}

let idCounter = 0
function newId() {
  idCounter += 1
  return `t${Date.now().toString(36)}-${idCounter}`
}

const DEFAULT_TEAMS: Team[] = [
  { id: "default-1", name: "Red Pandas", score: 0, color: "red" },
  { id: "default-2", name: "Blue Whales", score: 0, color: "blue" },
  { id: "default-3", name: "Golden Eagles", score: 0, color: "amber" },
  { id: "default-4", name: "Green Turtles", score: 0, color: "emerald" },
]

function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as {
        teams?: unknown
        target?: unknown
      }
      if (Array.isArray(parsed.teams)) {
        const usedColors: ColorKey[] = []
        const teams: Team[] = []
        for (const item of parsed.teams.slice(0, MAX_TEAMS)) {
          const t = item as {
            name?: unknown
            score?: unknown
            color?: unknown
          }
          const name =
            typeof t.name === "string" && t.name.trim()
              ? t.name.trim().slice(0, 40)
              : null
          if (!name) continue
          const score =
            typeof t.score === "number" && Number.isFinite(t.score)
              ? Math.max(0, Math.round(t.score))
              : 0
          let color = COLOR_ORDER.includes(t.color as ColorKey)
            ? (t.color as ColorKey)
            : null
          if (!color || usedColors.includes(color)) {
            color =
              COLOR_ORDER.find((c) => !usedColors.includes(c)) ??
              COLOR_ORDER[teams.length % COLOR_ORDER.length]
          }
          usedColors.push(color)
          teams.push({ id: newId(), name, score, color })
        }
        if (teams.length >= MIN_TEAMS) {
          const target =
            typeof parsed.target === "number" &&
            TARGET_OPTIONS.includes(parsed.target)
              ? parsed.target
              : 20
          return { teams, target }
        }
      }
    }
  } catch {
    /* storage unavailable — fall through to the defaults */
  }
  return { teams: DEFAULT_TEAMS, target: 20 }
}

function winnerLabelFor(teams: Team[], target: number) {
  if (target <= 0) return ""
  return teams
    .filter((t) => t.score >= target)
    .map((t) => t.name)
    .join(" & ")
}

export default function App() {
  const [initial] = useState<SavedState>(loadState)
  const [teams, setTeams] = useState<Team[]>(initial.teams)
  const [target, setTarget] = useState<number>(initial.target)
  const [sound, setSound] = useState(true)
  const [announce, setAnnounce] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [bump, setBump] = useState<{ id: string; at: number } | null>(null)
  const [reducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )

  const soundRef = useRef(sound)
  soundRef.current = sound
  const audioRef = useRef<AudioContext | null>(null)
  const bumpTimerRef = useRef<number | null>(null)
  // The winner label that has already been celebrated, so the fanfare
  // plays once per win — and never on page load (vanilla behaviour).
  const celebratedRef = useRef(winnerLabelFor(initial.teams, initial.target))

  // Scores auto-save: teams and target persist on every change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ teams, target }))
    } catch {
      /* storage unavailable */
    }
  }, [teams, target])

  const ensureAudio = useCallback(() => {
    try {
      audioRef.current =
        audioRef.current ||
        new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext)()
      if (audioRef.current.state === "suspended")
        void audioRef.current.resume()
      return audioRef.current
    } catch {
      return null
    }
  }, [])

  // Short blip on a score change — higher going up, lower going down.
  const blip = useCallback(
    (up: boolean) => {
      if (!soundRef.current) return
      const ctx = ensureAudio()
      if (!ctx) return
      try {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = "triangle"
        o.frequency.value = up ? 660 : 330
        const t = ctx.currentTime
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.2, t + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(t)
        o.stop(t + 0.25)
      } catch {
        /* audio unavailable */
      }
    },
    [ensureAudio]
  )

  // The win fanfare — a short rising run, in the family chime style.
  const fanfare = useCallback(() => {
    if (!soundRef.current) return
    const ctx = ensureAudio()
    if (!ctx) return
    try {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = "triangle"
        o.frequency.value = freq
        const t = ctx.currentTime + i * 0.15
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(t)
        o.stop(t + 0.8)
      })
    } catch {
      /* audio unavailable */
    }
  }, [ensureAudio])

  const winners = target > 0 ? teams.filter((t) => t.score >= target) : []
  const winnerLabel = winners.map((t) => t.name).join(" & ")

  useEffect(() => {
    if (winnerLabel && winnerLabel !== celebratedRef.current) {
      celebratedRef.current = winnerLabel
      fanfare()
      setAnnounce(`${winnerLabel} wins!`)
    } else if (!winnerLabel) {
      celebratedRef.current = ""
    }
  }, [winnerLabel, fanfare])

  useEffect(() => {
    document.title = winnerLabel
      ? `TeamPoints | ${winnerLabel} wins!`
      : "Teacher Tools: TeamPoints"
  }, [winnerLabel])

  const changeScore = useCallback(
    (id: string, delta: number) => {
      const team = teams.find((t) => t.id === id)
      if (!team) return
      const next = Math.max(0, team.score + delta)
      if (next === team.score) return
      setTeams((prev) =>
        prev.map((t) => (t.id === id ? { ...t, score: next } : t))
      )
      blip(delta > 0)
      if (!reducedMotion) {
        setBump({ id, at: Date.now() })
        if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current)
        bumpTimerRef.current = window.setTimeout(() => setBump(null), 220)
      }
    },
    [teams, blip, reducedMotion]
  )

  const addTeam = useCallback(() => {
    if (teams.length >= MAX_TEAMS) return
    const usedNames = teams.map((t) => t.name)
    const name =
      NAME_POOL.find((n) => !usedNames.includes(n)) ??
      `Team ${teams.length + 1}`
    const usedColors = teams.map((t) => t.color)
    const color =
      COLOR_ORDER.find((c) => !usedColors.includes(c)) ??
      COLOR_ORDER[teams.length % COLOR_ORDER.length]
    setTeams((prev) => [...prev, { id: newId(), name, score: 0, color }])
    toast(`${name} added.`, { duration: 3500 })
    setAnnounce(`${name} added`)
  }, [teams])

  const removeTeam = useCallback(
    (id: string) => {
      if (teams.length <= MIN_TEAMS) return
      const team = teams.find((t) => t.id === id)
      if (!team) return
      if (editingId === id) setEditingId(null)
      setTeams((prev) => prev.filter((t) => t.id !== id))
      toast(`${team.name} removed.`, { duration: 3500 })
      setAnnounce(`${team.name} removed`)
    },
    [teams, editingId]
  )

  const resetScores = useCallback(() => {
    setTeams((prev) => prev.map((t) => ({ ...t, score: 0 })))
  }, [])

  // Reset runs only from the AlertDialog confirm — never directly
  // from the toolbar button.
  const confirmResetScores = useCallback(() => {
    resetScores()
    toast("Scores reset.", { duration: 3500 })
    setAnnounce("Scores reset")
  }, [resetScores])

  const playAgain = useCallback(() => {
    resetScores()
    toast("Scores reset.", { duration: 3500 })
    setAnnounce("Scores reset. Play again!")
  }, [resetScores])

  const startRename = useCallback((team: Team) => {
    setEditingId(team.id)
    setDraft(team.name)
  }, [])

  const commitRename = useCallback(() => {
    if (!editingId) return
    const v = draft.trim()
    setTeams((prev) =>
      prev.map((t) => (t.id === editingId ? { ...t, name: v || t.name } : t))
    )
    setEditingId(null)
  }, [editingId, draft])

  const cancelRename = useCallback(() => setEditingId(null), [])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (document.documentElement.requestFullscreen)
      void document.documentElement.requestFullscreen()
  }, [])

  // Keyboard: F toggles fullscreen — inert while typing in a field,
  // while a dialog is open, or from a combobox (family guards).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "f" && e.key !== "F") return
      const t = e.target as HTMLElement
      if (
        t.tagName === "INPUT" ||
        t.tagName === "TEXTAREA" ||
        t.tagName === "SELECT"
      )
        return
      if (t.closest && t.closest('[role="dialog"], [role="alertdialog"]'))
        return
      if (t.closest && t.closest('[role="combobox"]')) return
      toggleFullscreen()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [toggleFullscreen])

  useEffect(
    () => () => {
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current)
    },
    []
  )

  const maxScore = Math.max(0, ...teams.map((t) => t.score))
  const gridCols =
    teams.length >= 5 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2"

  return (
    <TooltipProvider>
      <div className="flex h-svh flex-col items-center overflow-hidden bg-background px-4 py-3 text-foreground">
        <header className="flex w-full max-w-4xl shrink-0 flex-col items-center gap-1 text-center">
          <Badge variant="secondary">Teacher Tools</Badge>
          <h1 className="text-2xl font-bold tracking-tight">TeamPoints</h1>
          <p className="max-w-xl text-xs text-muted-foreground [@media(max-height:760px)]:hidden">
            A big-screen scoreboard for classroom team games.
          </p>
        </header>

        <main className="flex w-full min-h-0 flex-1 justify-center pt-3">
          <Card className="flex h-full w-full max-w-4xl flex-col gap-2 py-3">
            <CardHeader>
              <div className="flex items-start justify-end gap-4">
                <div className="flex items-center gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="How to use TeamPoints"
                      >
                        <Info />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>How to use</DialogTitle>
                        <DialogDescription>
                          TeamPoints in four steps.
                        </DialogDescription>
                      </DialogHeader>
                      <ol className="list-decimal space-y-2 pl-5 text-sm">
                        <li>
                          Rename any team — click its name, type the new name,
                          and press Enter.
                        </li>
                        <li>
                          Tap +1, +5 or +10 as teams score, and −1 to take a
                          point back. The crown follows the leaders.
                        </li>
                        <li>
                          Set a winning target for a finish line — the first
                          team to reach it wins, with a banner and a fanfare.
                        </li>
                        <li>
                          Scores save themselves in this browser — close the
                          tab and come back tomorrow, they are still here.
                        </li>
                      </ol>
                      <Separator />
                      <p className="text-sm text-muted-foreground">
                        Add up to six teams, or remove down to two. Scores
                        never go below zero.
                      </p>
                      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <Kbd>F</Kbd> Fullscreen
                        </span>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleFullscreen}
                        aria-label="Fullscreen"
                      >
                        <Maximize />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Fullscreen</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden [@media(max-height:700px)]:gap-2">
              <div className="sr-only" aria-live="polite">
                {announce}
              </div>

              {/* Champions banner */}
              {winners.length > 0 && (
                <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 [@media(max-height:700px)]:py-1.5">
                  <p className="flex items-center gap-2 text-lg font-bold text-amber-700 [@media(max-height:700px)]:text-base">
                    <Trophy className="size-5 shrink-0" />
                    {winnerLabel} wins!
                  </p>
                  <Button size="sm" onClick={playAgain}>
                    Play again
                  </Button>
                </div>
              )}

              {/* Controls */}
              <div className="flex shrink-0 flex-wrap items-end justify-center gap-x-6 gap-y-3">
                <div className="flex flex-col items-start gap-1.5 [@media(max-height:700px)]:flex-row [@media(max-height:700px)]:items-center">
                  <Label htmlFor="target">Winning target</Label>
                  <Select
                    value={String(target)}
                    onValueChange={(v) => setTarget(parseInt(v, 10))}
                  >
                    <SelectTrigger id="target" className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Off</SelectItem>
                      <SelectItem value="10">10 points</SelectItem>
                      <SelectItem value="20">20 points</SelectItem>
                      <SelectItem value="30">30 points</SelectItem>
                      <SelectItem value="50">50 points</SelectItem>
                      <SelectItem value="100">100 points</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex h-9 items-center gap-2">
                  <Switch
                    id="sound"
                    checked={sound}
                    onCheckedChange={setSound}
                  />
                  <Label htmlFor="sound">Sound</Label>
                </div>

                <Button
                  variant="outline"
                  onClick={addTeam}
                  disabled={teams.length >= MAX_TEAMS}
                >
                  <Plus /> Add team
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline">
                      <RotateCcw /> Reset scores
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Reset all scores?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Every team's score goes back to 0. Team names stay.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={confirmResetScores}
                      >
                        Reset scores
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {/* Team grid */}
              <div
                className={`grid min-h-0 flex-1 auto-rows-fr gap-3 [container-type:size] ${gridCols}`}
              >
                {teams.map((team) => {
                  const colors = COLORS[team.color]
                  const isLeader = maxScore > 0 && team.score === maxScore
                  const isEditing = editingId === team.id
                  return (
                    <div
                      key={team.id}
                      className={`relative flex min-h-0 flex-col overflow-hidden rounded-xl border shadow-sm ${colors.tint}`}
                    >
                      <div className={`h-2 w-full shrink-0 ${colors.strip}`} />
                      {teams.length > MIN_TEAMS && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute top-3 right-1.5 size-7 text-muted-foreground hover:text-foreground"
                          onClick={() => removeTeam(team.id)}
                          aria-label={`Remove ${team.name}`}
                        >
                          <X className="size-4" />
                        </Button>
                      )}
                      <div className="flex min-h-0 w-full flex-1 flex-col items-center px-3 pb-3 pt-2 [@media(max-height:700px)]:pb-2 [@media(max-height:700px)]:pt-1">
                        <div className="flex max-w-full items-center justify-center gap-2">
                          {isLeader && (
                            <Crown
                              className="size-6 shrink-0 fill-amber-400 text-amber-500"
                              aria-label="Leading team"
                            />
                          )}
                          {isEditing ? (
                          <Input
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitRename()
                              else if (e.key === "Escape") cancelRename()
                            }}
                            ref={(el) => {
                              el?.focus()
                              el?.select()
                            }}
                            maxLength={30}
                            aria-label="Team name"
                            className={`h-9 w-full max-w-56 bg-background text-center text-lg font-bold ${colors.name}`}
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startRename(team)}
                            title="Click to rename"
                            className={`max-w-full cursor-text truncate px-2 text-xl font-bold decoration-dashed underline-offset-4 hover:underline [@media(max-height:700px)]:text-lg ${colors.name}`}
                          >
                            {team.name}
                          </button>
                          )}
                        </div>

                        <div className="flex min-h-0 flex-1 items-center justify-center">
                          <span
                            className={`text-[clamp(1.75rem,min(13cqh,20cqw),6.5rem)] leading-none font-bold tabular-nums transition-transform duration-200 ${
                              bump && bump.id === team.id ? "scale-110" : ""
                            }`}
                          >
                            {team.score}
                          </span>
                        </div>

                        <div className="flex w-full shrink-0 gap-2 pt-1">
                          {[1, 5, 10].map((n) => (
                            <Button
                              key={n}
                              size="lg"
                              className="h-11 min-w-0 flex-1 text-base font-bold [@media(max-height:700px)]:h-9"
                              onClick={() => changeScore(team.id, n)}
                              aria-label={`Add ${n} points to ${team.name}`}
                            >
                              +{n}
                            </Button>
                          ))}
                          <Button
                            size="lg"
                            variant="outline"
                            className="h-11 min-w-0 flex-1 bg-background/60 text-base font-bold [@media(max-height:700px)]:h-9"
                            onClick={() => changeScore(team.id, -1)}
                            aria-label={`Take 1 point from ${team.name}`}
                          >
                            −1
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>

            <CardFooter className="flex flex-col items-center gap-3 [@media(max-height:560px)]:hidden">
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Kbd>F</Kbd> Fullscreen
                </span>
              </div>
            </CardFooter>
          </Card>
        </main>

        <footer className="shrink-0 pt-3 text-center text-xs text-muted-foreground [@media(max-height:560px)]:hidden">
          © 2026{" "}
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            asChild
          >
            <a
              href="https://rayjoshuaa-portfolio.pages.dev"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ray Joshua
            </a>
          </Button>
          . All rights reserved.
        </footer>
      </div>
      <Toaster position="bottom-right" />
    </TooltipProvider>
  )
}
