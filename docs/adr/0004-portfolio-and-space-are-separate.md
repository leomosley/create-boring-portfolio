# Portfolios come first; a Space is an extra

The tool makes two kinds of Site that are deliberately not interchangeable: a Portfolio (professional, Astro) and a Space (fun and personal, plain HTML, always on Nekoweb).
The Portfolio is the first-class citizen: the CLI always creates one by default and never asks "Portfolio or Space?".
A Space is only offered when the CLI runs inside an existing Portfolio that does not have one yet, so a user can never end up with a Space and no Portfolio.
A Space lives in a `space/` folder inside its Portfolio's repo and shares the Portfolio's Config, so the bio and links are written once; Space-only content goes under a `space` key. The two still deploy separately.
Each Template belongs to exactly one kind, so Items never need to say which kind they support; Nekoweb is part of a Space's Core, not a Host Item.
