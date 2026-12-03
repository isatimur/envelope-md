# Themes

Each theme has its own type, layout and decoration. List them with `node "ENGINE" themes`.

| Theme | Look | Good for |
| --- | --- | --- |
| `calligraphy` | Script name, spaced capitals, a gold double frame and a hand-drawn sprig. Centred address. | Weddings, formal invitations. |
| `minimal` | A clean grotesque, one blue rule, crop marks in the corners. Left-aligned. | Modern invitations, quiet mailings. |
| `festive` | A soft serif in green and berry red, a candy-stripe border, holly and snowflakes. | Holiday and greeting cards. |
| `kraft` | Typewriter ink on brown kraft paper, a stitched border, a wavy postmark. | Rustic events, pen-pals, small shops. |
| `corporate` | A navy monogram from your sender name, a teal rule, a serif name over a sans address. | Business mailings, client letters. |

## Pick a theme

- The user named one: use it.
- A wedding: `calligraphy`. A holiday card: `festive`. A business mailing: `corporate`.
- Not sure: run `preview` with three themes and let the user choose.

## Real coloured envelopes

The paper colour is part of the page. For a real kraft or coloured envelope, add `--ink-only` (or `"inkOnly": true`). The page then prints the ink and the decoration, and leaves the colour out.
