# The CLI writes Templates; shadcn adds Items

`shadcn add` cannot create a Site in an empty folder (it stops to ask about initialising a project), so the CLI writes a Template's files itself and only uses `shadcn add` for Items.
Every file target starts with `~/` so shadcn writes it relative to the Site's root; without it, shadcn moves files into `src/` whenever that folder exists.
The CLI resolves which Items an Item requires and passes them all to shadcn at once, because shadcn resolves registry dependency paths relative to the working directory, not to the Item.
Templates offer folders as extension points (for example a Portfolio renders every Section in `src/sections/` in file name order, and every component in `src/head/` inside `<head>`), so Items can add to a page without editing it.
