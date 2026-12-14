import { config } from "../../lib/site"

type Repo = { name: string; html_url: string; description: string | null; topics?: ReadonlyArray<string> }

const user = config.links.find((link) => link.startsWith("github.com/"))?.split("/")[1]

// Public repos tagged with the Config's github topic; an unreachable GitHub just means no extra projects
const repos: ReadonlyArray<Repo> = user
  ? await fetch(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
  : []

export default repos
  .filter((repo) => repo.topics?.includes(config.github))
  .map((repo) => ({ name: repo.name, url: repo.html_url.replace(/^https:\/\//, ""), description: repo.description ?? "" }))
