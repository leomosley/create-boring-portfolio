import { config } from "./site"

export type Day = { date: string; level: number; label: string }

const user = config.links.find((link) => link.startsWith("github.com/"))?.split("/")[1]

// GitHub's public calendar fragment; an unreachable GitHub just means no calendar
const html: string = user
  ? await fetch(`https://github.com/users/${user}/contributions`)
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => "")
  : ""

const labels = new Map([...html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)].map(([, id, label]) => [id!, label!]))

const days: ReadonlyArray<Day> = [...html.matchAll(/<td[^>]*data-date="([^"]+)"[^>]*>/g)]
  .map(([cell, date]) => ({
    date: date!,
    level: Number(cell.match(/data-level="(\d)"/)?.[1] ?? 0),
    label: labels.get(cell.match(/id="([^"]+)"/)?.[1] ?? "") ?? "",
  }))
  .sort((a, b) => a.date.localeCompare(b.date))

const offset = days[0] ? new Date(days[0].date).getUTCDay() : 0

// Columns of seven days starting on Sunday, with the first week padded so weekdays line up
export const weeks: ReadonlyArray<ReadonlyArray<Day | undefined>> = Array.from(
  { length: Math.ceil((offset + days.length) / 7) },
  (_, w) => Array.from({ length: 7 }, (_, d) => days[w * 7 + d - offset]),
)

export const total = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1]?.replaceAll(",", "") ?? 0)

export const profile = user ? `github.com/${user}` : undefined
