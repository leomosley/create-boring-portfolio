const url = (u) => (/^https?:\/\//.test(u) ? u : `https://${u}`)

const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

// The bio only supports bold and links
const markdown = (s) =>
  escape(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\[(.+?)\]\((.+?)\)/g, (_, text, href) => `<a href="${url(href)}">${text}</a>`)

const config = await fetch("/config.json").then((r) => r.json())

// A Space shares the Portfolio's name, bio and links unless it overrides them
const space = { ...config, ...config.space }

document.title = space.domain
document.querySelector("[data-name]").textContent = space.name
document.querySelector("[data-bio]").innerHTML = markdown(space.bio)
document.querySelector("[data-links]").innerHTML = [
  ...space.links.map((link) => `<a href="${url(link)}">${link.split("/")[0].split(".").slice(-2)[0]}</a>`),
  `<a href="https://${config.domain}">portfolio</a>`,
  `<a href="https://nekoweb.org/follow/${space.domain}">follow me</a>`,
].join("")

// Every Widget an Item has added to widgets/ exports a function that receives the Space's config
const widgets = await fetch("/widgets.json").then((r) => r.json())
for (const widget of widgets) (await import(`/widgets/${widget}`)).default(space)
