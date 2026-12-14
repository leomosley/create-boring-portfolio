import { defineConfig } from "astro/config"
import config from "../boring-portfolio.config.json" with { type: "json" }

export default defineConfig({ site: `https://by.${config.domain}` })
