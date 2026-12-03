# Address order by country

The engine lays out the lines. It does not look addresses up, and it does not fix them. It warns when a postcode does not fit the country's shape.

Set `country` on the job to the country you post from. Set `country` on a person when they live elsewhere.

| Code | Lines, top to bottom |
| --- | --- |
| `uk` | Name, line1, line2, TOWN in capitals, county, postcode (upper case, one space, own line). |
| `us` | Name, line1, line2, `City, ST ZIP`. |
| `de` | Name, line1, line2, `PLZ City`. |
| `fr` | Name, line1, line2, `CODE POSTAL VILLE` (city in capitals). |
| `jp` | `〒123-4567`, then region, city and line1, then line2, then the name. A name in Han or kana gets 様 unless it ends in an honorific. |
| other | Name, line1, line2, `postcode city`, region. |

## Mail going abroad

When a person's country differs from yours, the last line is the destination country in capitals: `GERMANY`, `UNITED KINGDOM`. For the five countries the name is in English. For any other country the engine prints what you wrote, in capitals.

A country name or code is matched in several spellings: `UK`, `GB`, `United Kingdom`, `USA`, `Deutschland`, `日本`.

## What it does not do

- No address look-up or check against a postcode file.
- Japanese is horizontal only. There is no vertical (tategaki) layout and no seven-box postcode frame.
- No CEDEX for France. No state-name to abbreviation conversion for the US.
- Germany: no `D-` prefix and no Bundesland line.
- Only the five countries have their own order. All others use the plain one.
- Tracker and label headings are in English.

Post offices publish the rules. Before a big mailing, print one envelope on plain paper and compare it to your post office's guide.

## Where the parts sit

All sizes follow one rule. The return address is top left. The stamp box is top right. The recipient block starts at 40% of the width, below the stamp, and stops 14 mm above the bottom edge, which sorting machines keep free for a barcode. Every mark stays 8 mm inside the edge, because printers cannot reach it.
