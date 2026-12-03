# Guest list JSON

One job is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

## Top level

| Field | Type | What it holds |
| --- | --- | --- |
| `recipients` | list | One envelope per person. Needed unless `recipientsFile` is set. Up to 500. |
| `recipientsFile` | text | A CSV file next to the JSON. Its rows come after `recipients`. |
| `from` | object | The return address, printed top left. |
| `country` | `uk` `us` `de` `fr` `jp` | The country you post from. Default `us`. See [countries.md](countries.md). |
| `size` | `dl` `c5` `c6` `us10` `a7` `a2` | Envelope size. Default `us10` for `us`, otherwise `dl`. |
| `theme` | see [themes.md](themes.md) | Default `minimal`. |
| `stamp` | true or false | A dashed stamp box, top right. |
| `ornament` | true or false | The theme's decoration. Default true. |
| `inkOnly` | true or false | No paper colour. Use it for real coloured envelopes. |
| `title` | text, 120 | Name of the job. Shown on the RSVP tracker. |
| `subtitle` | text, 160 | A line under the title on the tracker, such as a date. |
| `lang` | language tag | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `labels` | object | `sheet` (see below) and `skip` (labels already used on the first sheet). |

Any other field is an error.

## A person

| Field | Required | What it holds |
| --- | --- | --- |
| `name` | yes | The line printed first (last for `jp`). Up to 80 characters. |
| `line1` | one of line1, city or postcode | Street and number. |
| `line2` | no | Flat, building or company. |
| `city`, `region`, `postcode` | no | `region` is a state, county or prefecture. |
| `country` | no | A name or code. Leave it out for your own country. |
| `group` | no | Shown on the tracker, such as "Bride's family". |
| `party` | no | Seats for this invitation, 1 to 99. Default 1. |
| `rsvp` | no | `yes`, `no`, `maybe` or `pending`. |
| `note` | no | A diet or any note. Shown on the tracker. |

## CSV

The first row is the header. It needs a name column. Columns are matched without regard to case:

- `name` (also `full_name`, `guest`, `recipient`)
- `line1` (`address`, `street`), `line2` (`address2`, `apartment`, `unit`)
- `city` (`town`), `region` (`state`, `county`, `province`), `postcode` (`zip`, `postal_code`, `plz`)
- `country`, `group` (`side`, `table`), `party` (`seats`), `rsvp` (`reply`, `status`), `note` (`notes`, `diet`)

The parser follows RFC 4180: quoted fields, `""` for a quote, line breaks inside quotes, CRLF or LF. It accepts a BOM. If the header has a semicolon or tab and no comma, it uses that instead. Unknown columns give a warning. Errors name the file and the row.

## Sizes

`node "ENGINE" sizes` lists them. Envelopes print landscape at true size.

| Id | Size |
| --- | --- |
| `dl` | 220 × 110 mm |
| `c5` | 229 × 162 mm |
| `c6` | 162 × 114 mm |
| `us10` | 9½ × 4⅛ in |
| `a7` | 7¼ × 5¼ in |
| `a2` | 5¾ × 4⅜ in |

Label sheets: `a4-3x7`, `a4-2x8`, `letter-3x10`, `letter-2x5`. They follow the common Avery layouts (L7160, L7162, 5160, 5163). Check your pack before a big print.

## Example

```json
{
  "title": "Imogen and Rafael: wedding guests",
  "theme": "calligraphy",
  "size": "a7",
  "country": "uk",
  "stamp": true,
  "from": { "name": "Imogen Hale & Rafael Moreau", "line1": "14 Example Gardens", "city": "Fernbury", "postcode": "ZZ1 4AB" },
  "recipientsFile": "wedding-guests.csv"
}
```
