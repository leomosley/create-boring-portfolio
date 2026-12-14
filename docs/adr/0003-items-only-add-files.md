# Items only add files and are switched on in a JSON Config

shadcn can add files but not edit existing ones, so an Item never modifies a file it does not own.
Each Template reads one `boring-portfolio.config.json` and maps its keys to behaviour; adding an Item means adding files plus one entry in the Config.

## Considered Options

- Folder conventions the Template discovers automatically: less for the user to type, but every extension point must be designed up front.
- A TypeScript Config: type-checked, but the `space` Template (plain HTML) has no build step to run it. JSON plus a published JSON Schema keeps editor checking without one.
