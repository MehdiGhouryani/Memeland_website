# MemeLand web fonts

The site bundles three unmodified variable font files and their upstream SIL Open Font License notices.

| Font | Role | Weight axis |
| --- | --- | --- |
| Estedad Variable (WOFF2) | Primary typeface for Persian UI, headings and editorial content | 100–900 |
| Inter Variable (WOFF2) | English UI, Latin ticker/symbol text, technical identifiers and tabular market figures | 100–900 |
| Space Grotesk Variable (TTF) | Latin MemeLand wordmark, small brand tagline and hero signature labels; not used for body copy or financial figures | 300–700 |

## Sources

- Estedad: https://github.com/aminabedi68/Estedad
- Inter: https://github.com/rsms/inter
- Space Grotesk: https://github.com/floriankarsten/space-grotesk

The matching SIL Open Font License 1.1 notices are included as `OFL-Estedad.txt`, `OFL-Inter.txt` and `OFL-SpaceGrotesk.txt`. The upstream font files are bundled without modification.

The Next.js root layout loads all three fonts through `next/font/local`. CSS assigns Estedad to RTL/Persian reading, Inter to LTR/English pages and explicitly marked Latin data, and Space Grotesk to the `MemeLand` wordmark and small Latin brand accents. All font assets are served by the site itself; no external font service is needed at runtime or build time. The `.font-numeric` utility enables tabular lining numerals where column alignment matters.
