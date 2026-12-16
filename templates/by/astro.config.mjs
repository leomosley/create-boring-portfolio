import { defineConfig } from "astro/config"
import editor from "create-boring-portfolio/astro"
import config from "../boring-portfolio.config.json" with { type: "json" }

export default defineConfig({ site: `https://by.${config.domain}`, integrations: [editor()] })
