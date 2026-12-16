import { defineConfig } from "astro/config"
import editor from "create-boring-portfolio/astro"
import config from "../boring-portfolio.config.json" with { type: "json" }

// Every link with a slug gets a short link, e.g. link.ada.dev/cv
const redirects = Object.fromEntries(
  (config.link ?? []).filter((link) => link.slug).map((link) => [`/${link.slug}`, `https://${link.url}`]),
)

export default defineConfig({ site: `https://link.${config.domain}`, redirects, integrations: [editor()] })
