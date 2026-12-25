# Handa artwork and credits

Design by Sethun (https://www.instagram.com/designedbysethun/). Please show **DESIGNED BY SETHUN** on the design, linked to that address.

| File                                                 | What it is                                    |
| ---------------------------------------------------- | --------------------------------------------- |
| `layers/handa_bg.webp`, `layers/hwide_bg.webp`       | Sky, lagoon and rocks, for phone and computer |
| `layers/handa_front.webp`, `layers/hwide_front.webp` | Trees and water in front of the moon          |
| `layers/handa_glint.webp`, `layers/hwide_glint.webp` | Light on the water                            |
| `layers/handa_couple.webp`                           | The couple (not real people)                  |
| `layers/grain.webp`                                  | Grain overlay                                 |
| `layers/moonmap.webp`                                | Moon surface, used to light the moon in code  |

The lagoon, the couple and the grain were made with an AI image model (Gemini) for this card.

## Moon surface: open item

The moon surface came with the globe.gl package's moon example (MIT licence), which does not name its source. It looks like NASA's CGI Moon Kit, but that is not confirmed. Before launch, replace it with NASA's own files and credit "NASA's Scientific Visualization Studio":

1. Download `lroc_color_2k.jpg` and `ldem_3_8bit.jpg` from https://svs.gsfc.nasa.gov/4720
2. Rebuild `layers/moonmap.webp` from them with the card's `moonmap.py` script.

## Moon position

`moon.ts` uses the `suncalc` package (version 2.1.4) by Volodymyr Agafonkin, under its BSD-style licence (in `node_modules/suncalc/LICENSE`).

## Fonts

- Noto Serif Display, Noto Serif Sinhala and Noto Serif Tamil (weight 500), files in `fonts/`. Each licence is in `fonts/`: `noto-serif-display-LICENSE.txt`, `noto-serif-sinhala-LICENSE.txt`, `noto-serif-tamil-LICENSE.txt` (SIL Open Font License 1.1).
- General Sans (weights 500 and 600), loaded from Fontshare: https://www.fontshare.com/fonts/general-sans (Fontshare free licence).
