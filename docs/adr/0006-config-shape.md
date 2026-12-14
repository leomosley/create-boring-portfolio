# The Config is plain JSON with four Core keys

The Config has four Core keys (`domain`, `name`, `bio`, `links`); everything else a Site needs, such as its title, description, canonical URL and `by.` subdomain, is derived from them.
`bio` is a Markdown string limited to bold and links, and every URL is written without `https://`, with link icons inferred from the hostname so any site works without a platform list.
An Item gets a top-level key named after itself only when it needs data from the user (`work` does, `blog` and `rss` do not).
`by` holds its own list of URLs; `space` is the only nested object and inherits `name`, `bio` and `links` unless it overrides them.
The schema is written once with Effect Schema in the CLI, which validates the Config and publishes a generated JSON Schema for editors at create.boring-portfolio.dev/schema.json; Sites import the JSON directly and ship no schema code.
