# Tarkov PvE Loot Board

Open the [loot board](https://jrossell210.github.io/tarkov-pve-loot-board/) and press F11 for the full-screen view. For a local copy, open index.html.

Choose a category above either panel. Scroll inside the panel for more items. Hover or focus the market note to read changes since the previous observed top ten. Open Ammunition for the top twenty full stacks or filter to one caliber. Search by item name or abbreviation to compare up to three items.

The board checks the [Tarkov.dev PvE JSON API](https://tarkov.dev/api/) every thirty minutes. It ranks loot by payout per inventory square, using the best trader quote unless a flea-eligible item earns at least 20,000 more roubles on the flea. Ammo uses that rule for a full stack. Flea fees are excluded. Offers are scanner observations. The browser keeps the latest successful catalog and can start from a bundled snapshot if the API is unavailable. Remote item images require a connection.

Damage and penetration come from the PvE catalog. The six armor-class ratings are reference data from [EFT Ammo](https://www.eft-ammo.com/). Unmatched ratings are labeled in the interface. Game artwork and names belong to Battlestate Games and their respective owners. Item images are served by Tarkov.dev. This is an unofficial fan companion.

The site runs directly on GitHub Pages. To regenerate the browser scripts after editing the TypeScript sources, run `node build.mjs` with Node 24 or later.
