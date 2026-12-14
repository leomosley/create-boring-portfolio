# Every Item uses the shadcn registry format, including non-UI ones

Items cover UI, blog parts, integrations and infra (for example a Vercel deploy), not just components.
We still publish them all as shadcn registry items because shadcn already handles dependency resolution, file writing, target paths and env vars, so we write no install or registry server code.
The CLI is a thin Effect wrapper that prompts and then calls `shadcn`.
Because Items are per Template, they are named with a Template prefix (`portfolio/blog`, `space/music-player`) rather than carrying a compatibility field.
