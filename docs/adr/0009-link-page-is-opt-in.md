# The Link page is a separate, opt-in Site

The Link page is its own Template, like the By page, rather than an Item on the By page or a route on the Portfolio.
It does a different job from both: the By page lists what the user has made, while the Link page holds whatever links they want to share, which change often and include things that are not theirs.
It lives in a `link/` folder inside the Portfolio's repo, shares the Portfolio's Config (its links go under a `link` key) and deploys separately on the `link.` subdomain.
It uses the Portfolio's dark styling, since both present the user to the same visitors.
Unlike the By page it is opt-in, because many users will never want one.

Short links are Astro redirects built from the Config, so a host with redirect support serves them as real redirects and a plain static host falls back to a refresh page.
Thumbnails come from each link's preview image, fetched at build time, with an image in the Config to override it; a page that is slow or has no preview image just gets no thumbnail.

## Considered Options

- A Section on the By page: less to deploy, but it would live on `by.` instead of `link.` and mix the two jobs.
- A `/links` route on the Portfolio with `link.` redirecting to it: no new Site, but it carries the Portfolio's header and footer.
- Thumbnails only from the Config: no network at build time, but most users would never add one.
