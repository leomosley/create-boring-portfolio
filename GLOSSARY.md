# Boring Portfolio

A tool that creates small personal websites for developers and lets them grow the site by adding pieces from a shared catalogue.

## Kinds of site

**Site**:
Any website the tool creates and the user owns; every Site is a Portfolio, a By page, a Link page or a Space.
_Avoid_: App, project

**Portfolio**:
A Site that presents the user professionally: who they are, what they have built and how to reach them.
_Avoid_: Homepage, CV

**By page**:
A Site listing all of a user's projects and websites on one page, served on the `by.` subdomain of their Portfolio; recommended, so every new Portfolio gets one unless the user opts out.
_Avoid_: Showcase

**Link page**:
An optional Site of the links a user wants to share, each with an optional short link and thumbnail, served on the `link.` subdomain of their Portfolio.
_Avoid_: Link-in-bio, linktree, links page

**Short link**:
A path on the Link page, such as `link.ada.dev/cv`, that redirects to one of its links.
_Avoid_: Slug, alias, vanity URL

**Space**:
An optional extra Site that is a fun, personal corner of the web, always hosted on Nekoweb; it belongs to an existing Portfolio and shares its Config.
_Avoid_: Cyberspace, homepage, den, html site

**Template**:
A starting point for one kind of Site, named after its kind of Site: `portfolio`, `by`, `link` or `space`.
_Avoid_: Base, starter, boilerplate, target

**Core**:
What a Site has before any Item is added.
For a Portfolio: a bio, the user's links, page metadata and a not-found page.
For a Space: the same, plus its Nekoweb deployment and follower and view counts.
_Avoid_: Base, defaults

**Config**:
The single file in a Portfolio that declares the content of the Portfolio and of its By page and Space, and switches on their Items.
_Avoid_: Settings, site config

**Editor**:
What a Portfolio, By page or Link page becomes while its dev server runs: Config content can be edited, reordered and added to on the page itself, and new Sections added from the Registry.
_Avoid_: CMS, devtools, admin, builder

## Registry

**Registry**:
The catalogue of Items a user can add to their Site.
_Avoid_: Component library, marketplace

**Item**:
One addable piece of the Registry, built for a single Template; every Item is a Section, Widget, Source, Artefact, Host or Analytics.
_Avoid_: Component, plugin, module, add-on

**Section**:
An Item that adds content the user writes or lists to the page, such as Work, Projects, Blog or Friends.
_Avoid_: Block, part

**Widget**:
An Item that adds a self-contained interactive piece, such as a music player or command menu.
_Avoid_: Component, gadget, toy

**Source**:
An Item that fills a Section with data from another service, such as GitHub projects.
_Avoid_: Integration, feed, sync

**Artefact**:
An Item that produces something for machines rather than visitors, such as an RSS feed, sitemap or link preview images.
_Avoid_: Output, artifact, export

**Host**:
An Item that deploys a Portfolio somewhere, such as Vercel.
_Avoid_: Deploy, target, infra

**Analytics**:
An Item that records how visitors use a Site, such as Vercel Analytics.
_Avoid_: Tracker, telemetry, stats
