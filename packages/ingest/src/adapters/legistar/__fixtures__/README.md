# Legistar Mock API Fixtures

## Overview

Real-world deterministic test fixtures captured from the Legistar Web API on **2026-07-02**.

## Source Endpoint

```
https://webapi.legistar.com/v1/{slug}/events
```

Slugs:
- `kansascity` → Kansas City, Missouri (KCMO)
- `olatheks` → Olathe, Kansas

## Field Subset

Each event fixture contains only these fields (original API has 23+ fields):

- `EventId` — unique event identifier
- `EventDate` — ISO 8601 date
- `EventTime` — meeting time string
- `EventBodyName` — committee/council name
- `EventAgendaFile` — URL to agenda PDF or `null`
- `EventMinutesFile` — URL to meeting minutes PDF or `null`
- `EventInSiteURL` — Legistar detail page URL
- `EventLocation` — physical meeting location

All other fields dropped to keep fixtures small and stable.

## Fixture Details

### KCMO (`mock.api.legistar.kansascity.json`)

- **Events**: 4
- **With both agenda & minutes**: 4
- **Future events**: 0
- **Body names**: Council, Finance/Governance/Public Safety Committee, Transportation/Infrastructure/Operations Committee, Special Committee for Legal Review
- **Date range**: 2022-03-08 to 2022-03-10
- **Example body**: `Council`

All events are past-dated (March 2022); this jurisdiction's API does not return future scheduled meetings in the fetch window.

### Olathe (`mock.api.legistar.olatheks.json`)

- **Events**: 5
- **With both agenda & minutes**: 4
- **Future events**: 1
- **Body names**: City Council
- **Date range**: 2026-05-27 to 2026-07-07
- **Example body**: `City Council`

Includes one future meeting (2026-07-07) with agenda but no minutes yet, and past meetings with complete documentation.

## Validation

JSON is valid and parses cleanly:

```bash
node -e "JSON.parse(require('fs').readFileSync('<path>', 'utf8'))"
```

## Notes

- Fixtures are trimmed real responses, not generated or mocked from specification.
- `EventAgendaFile` and `EventMinutesFile` contain real URLs to Legistar-hosted PDFs.
- Capture date is 2026-07-02; all dates are stable and deterministic.
- Do NOT manually edit these files; regenerate from live API if data structure changes.
