# MEMELAND web fonts

The site bundles two unmodified variable WOFF2 fonts and their upstream license notices.

| Font | Role | Weight axis |
| --- | --- | --- |
| Estedad Variable | Primary typeface for Persian UI, headings and editorial content | 100–900 |
| Inter Variable | English UI, Latin ticker/symbol text, technical identifiers and tabular market figures | 100–900 |

## Sources

- Estedad: https://github.com/aminabedi68/Estedad
- Inter: https://github.com/rsms/inter

The matching SIL Open Font License 1.1 notices are included as `OFL-Estedad.txt` and `OFL-Inter.txt`. The upstream font files are bundled without modification.

The Next.js root layout loads both through `next/font/local`. CSS assigns Estedad to RTL/Persian pages and Inter to LTR/English pages and explicitly marked Latin data. The `.font-numeric` utility enables tabular lining numerals where column alignment matters.
