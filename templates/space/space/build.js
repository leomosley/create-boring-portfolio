// Copies the shared Config next to the page and lists the Widgets Items have added
import { copyFileSync, readdirSync, writeFileSync } from "node:fs"

copyFileSync("../boring-portfolio.config.json", "config.json")
writeFileSync("widgets.json", JSON.stringify(readdirSync("widgets").filter((file) => file.endsWith(".js"))))
