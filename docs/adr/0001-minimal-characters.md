# Fewest characters is the fitness function

Everything in the rewrite is judged by how few characters it takes, and when two designs both work we pick the smaller one, even if the other is more flexible.
This applies to three things:

- **Code**: lean on existing tools (shadcn, Astro, Effect) instead of writing our own.
- **The interface**: the fewest commands, flags, prompts and Config keys a user has to type or read to get a working Portfolio.
- **Types**: the smallest type definitions that still describe the domain exactly; derive types from schemas instead of declaring them twice.
