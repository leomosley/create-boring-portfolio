# The built Registry ships inside the CLI package

The Registry is built into JSON files inside the CLI package and `shadcn add` is pointed at those local files.
This needs no Registry host, works offline, and guarantees the CLI and the Items it offers are always the same version.
A hosted Registry can be added later without changing Items, since the files are standard shadcn registry items.
