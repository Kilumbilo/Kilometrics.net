# Calculator usage analytics

The existing Google tag (`G-WR10K3J137`) sends `calculation_complete` through
`window.gtag`. No additional tags, configurations, storage, or page-view events
are introduced.

## Completion rules

- Flats and bars: after Calculate renders a result, provided every dimension
  and the resulting mass is finite and positive.
- Sections: after a genuine user designation selection renders a finite,
  positive weight and stays selected for one second. Rapid selections are
  coalesced; changing the form cancels the pending event. Initialization,
  dataset fetching, and synthetic change events do not count.
- The last emitted input/result combination is remembered independently for
  each calculator for the current page visit. Repeating it emits nothing.
  A different successful calculation can emit another event. Reloading resets
  this memory. Input editing alone does not emit events.

Only these categorical parameters are sent:

| Parameter | Values |
| --- | --- |
| `calculator_type` | `flats`, `bars`, `sections` |
| `steel_section_type` | `flat_sheet`, bar shape (e.g. `Round Bar`), or dataset section family (e.g. `Channels`) |
| `unit_system` | `metric`, `imperial`, or `mixed`; sections use `metric` |

No dimensions, mass values, section designations, material selections, or
contact details are included. Input validation here gates analytics only;
existing formulas, result rendering, and interface behaviour are unchanged.

## Privacy

The repository currently loads GA4 directly and contains no consent manager
or Consent Mode commands. This change leaves that policy and tag setup intact.
It uses the existing tag's consent handling, honors
`window['ga-disable-G-WR10K3J137']`, and suppresses the custom event when the
latest explicit `analytics_storage` setting in the existing dataLayer consent
commands is `denied`. It never grants consent. Missing or failing analytics
does not interrupt results. Suppressed events are not queued for later replay.

## Verify after deployment

1. Connect the deployed page through [Google Tag Assistant](https://tagassistant.google.com/)
   to enable debug mode for your browser. Use the GA4 property associated with
   `G-WR10K3J137`, then open Admin > Data display > DebugView and select your device.
2. Calculate flats with positive dimensions. Find `calculation_complete` and
   inspect its Parameters. Click Calculate again unchanged: expect no second
   event. Change dimensions without calculating: expect no event. Calculate
   the changed valid dimensions: expect another event.
3. Check blank, zero, and negative dimensions: expect no completion events.
   Repeat with bars, including imperial and mixed units.
4. Select a section family: expect no event. Select a designation and wait
   one second: expect one event with `calculator_type=sections`. Rapidly change
   designations: expect only the final settled selection. An unchanged repeated
   selection should not emit again.
5. In a separate test page visit with the GA opt-out flag enabled or
   `analytics_storage` denied before calculating, verify results still work
   and the custom event is suppressed. DebugView may omit traffic when consent
   is denied. Do not change production consent settings to enable testing.

Debug mode is not enabled globally by the implementation. See Google's
[DebugView guide](https://support.google.com/analytics/answer/7201382).

## Custom dimensions

Under Admin > Data display > Custom definitions > Create custom dimension,
create three dimensions with scope **Event** and these exact event parameters:
`calculator_type`, `steel_section_type`, and `unit_system`. Give them readable
names such as Calculator type, Steel section type, and Unit system.

No custom metric or GA4 Create event rule is required. The event can be inspected
in DebugView before these dimensions exist. Allow up to 48 hours after
registration for the custom dimensions to become available in reporting;
filter reports or Explorations by `event_name = calculation_complete`.
See Google's [event parameter documentation](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters).

## Local checks

Run `node --check script.js` and
`node --test tests/calculation-analytics.test.cjs`.
The tests use a mocked DOM, tag, and timers; they do not send data to Google.
Actual collection in the GA4 property must be verified after deployment.


## Verification record - 20 December 2026

### Deployed homepage links: passed

Fetched these production URLs directly over HTTPS; each returned HTTP 200
without changing its URL:

- https://kilometrics.net/
- https://kilometrics.net/about/about.html
- https://kilometrics.net/glossary/glossary.html
- https://kilometrics.net/privacy/privacy.html
- https://kilometrics.net/terms/terms.html

Parsed the returned HTML for every page. Each contains 25 homepage anchors
with `href="/"` (125 total), including navigation logos and footer links.
No anchor href contains `index.html`. All 125 root links resolve to
`https://kilometrics.net/`, which returned HTTP 200. The homepage canonical
remains exactly `https://kilometrics.net/`.

The link fix was committed and pushed as `8eb39f8`. This production check
confirms the corrected links are deployed; it does not confirm Ahrefs has
recrawled or cleared the warning.

### Ahrefs recrawl: pending access

No recrawl was requested. Browser discovery failed with "The browser access
host is unavailable"; native computer access was also unavailable. No connected
Ahrefs tools are available in this session. Plugin directory discovery found
an Ahrefs integration, but its advertised tools do not expose a Site Audit
recrawl action.

Next: open the Kilometrics Site Audit project in Ahrefs, request a new crawl,
and record the crawl date and the status of "Canonical URL has no incoming
internal links" after the crawl finishes.

### GA4 collection and custom dimensions: pending access

Fetched production `script.js` successfully and confirmed that it contains
`calculation_complete` tracking. This verifies deployed code presence only;
it does not establish that Google received any events.

The Tag Assistant/DebugView checklist above was not executed because browser
access is unavailable. No authenticated GA4 connection is available. None of
these custom dimension registrations was inspected or changed:

- `calculator_type`
- `steel_section_type`
- `unit_system`

Next, when browser access is restored:

1. Run the full Tag Assistant/DebugView checklist above against the property
   associated with `G-WR10K3J137`; record observed events and parameters.
2. Inspect all three custom dimensions and record their event scope and exact
   parameter names. Record any missing registrations before making changes.
3. Replace these pending statuses with observed results. Keep production
   collection, custom dimension registration and local test results distinct.

The three existing mocked calculator/analytics tests passed during the
homepage-link work. They do not verify real GA4 collection. This verification
record introduces no application, tracking configuration, or SEO changes.
