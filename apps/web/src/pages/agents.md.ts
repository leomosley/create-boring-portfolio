import { command, configKey, items } from "../lib/registry"

const rows = items
  .map((i) => `| ${i.template} | \`${i.name}\` | ${i.kind} | ${i.description} | ${configKey(i)} | ${(i.requires ?? []).join(", ") || "none"} |`)
  .join("\n")

export const agents = `# Set up a Boring Portfolio

You are an AI coding agent setting up a personal website for the user with create-boring-portfolio.
Follow these steps in order. Every prompt the CLI has can be answered with a flag, so pass all of them and nothing is asked interactively.

## 1. Gather the answers

Find what you can yourself and ask the user only for the rest:

- **GitHub username**: from \`gh api user --jq .login\` or \`git config github.user\`. Their name, bio, website and social links are read from their public GitHub profile.
- **Name**: what the site calls them.
- **Domain**: where the Portfolio will live, written without \`https://\`, e.g. \`ada.dev\`.
- **Bio**: one or two sentences. Only Markdown bold (\`**text**\`) and links (\`[text](example.com)\`) are supported.
- **By page**: a second, plain page on \`by.<domain>\` listing everything they have made. Recommended; on by default.
- **Items**: which parts to include, from the table below. If unsure, use \`blog,projects,github,rss,sitemap,opengraph\`.

## 2. Create the Portfolio

\`\`\`sh
${command} portfolio --github <username> --name "<name>" --domain <domain> --bio "<bio>" --items <items>
\`\`\`

Add \`--no-by\` to skip the By page. Items that other Items need are added automatically.

## 3. Fill in the Config

Everything about the user lives in \`portfolio/boring-portfolio.config.json\`. Items that need data were given an example entry: replace each example with the user's real content. Write every URL without \`https://\`. The file has a JSON Schema, so your editor and the CLI will flag mistakes.

Blog posts are Markdown files in \`portfolio/blog/\` with \`title\`, \`date\` and \`description\` front matter.

## 4. Check it

\`\`\`sh
cd portfolio && npm run build
\`\`\`

Then \`npm run dev\` to preview it. The By page is a separate site in \`portfolio/by/\` with the same commands.

## 5. Deploy it

The Portfolio is a static Astro site: deploy the folder to any static host. On Vercel, add the \`vercel\` Item and import the repo.
The By page is a second site: deploy it from the \`by/\` folder (on Vercel, a second project with \`by\` as its root directory) and point \`by.<domain>\` at it.

## Adding to it later

Run the CLI inside the Portfolio folder:

- More Items: \`${command} --items rss,sitemap\`
- A Space, a fun personal site on Nekoweb that shares the Portfolio's Config: \`${command} --space <name>.nekoweb.org --items friends,wordmark,background\`. Then tell the user to add a \`NEKOWEB_API_KEY\` secret to their GitHub repo so pushes deploy it.
- Items for an existing Space: \`${command} --items music-player\`

## Items

| Site | Item | Kind | What it does | Config key | Requires |
| --- | --- | --- | --- | --- | --- |
${rows}

## Rules

- Never edit files an Item added; change the Config instead.
- Never write \`https://\` in the Config.
- Do not add keys the schema does not know; the CLI refuses an invalid Config.
`

export const GET = () => new Response(agents, { headers: { "content-type": "text/markdown; charset=utf-8" } })
