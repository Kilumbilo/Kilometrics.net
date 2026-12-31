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

## Glossary SEO Phase 1 - 30 December 2026

Status: implemented locally for review; not deployed. This existing analytics
and search-audit document holds the SEO record; no dedicated SEO document or
local translation resources exist in this checkout.

### Search Console baseline

User-supplied evidence for 29 September - 28 December 2026, glossary page:
460 impressions, 0 clicks (0% CTR). Query rows are a subset of page impressions.

| Keyword | Impressions | Average position |
| --- | ---: | ---: |
| Steel sections | 293 | 57.2 |
| Hot rolled sections | 23 | 71.5 |
| Steel section | 22 | 47.6 |
| Steel section index | 19 | 60.3 |
| Steel section sizes | 7 | 5.6 |
| Structural steel sections | 5 | 8.8 |

### Changes

Only `glossary/glossary.html` application content changed:

- Title: Steel Sections – Sizes, Types & Mass Tables | Kilometrics
- Description: Explore steel section types, sizes and mass tables, including hot rolled, cold-formed and hollow sections. A free reference for construction professionals.
- Open Graph, Twitter and CollectionPage JSON-LD title/description match.
- H1: Steel Sections and Mass Tables. Introduction explains the section index,
  sizes and typical mass lookup for quantity surveyors, engineers, fabricators
  and construction professionals, with costing and planning use cases.
- Heading hierarchy: one H1; 23 profile H2s with table H3s; contact H2 with two
  H3s. Page-scoped CSS mirrors the previous heading styles and mobile breakpoint
  so the semantic changes retain the existing typography.
- URLs, anchors, canonical, existing language configuration, steel data, mass
  tables, calculator code, GA4 and interaction scripts remain unchanged.

### Multilingual behaviour

`lang-detect.js` redirects consenting visitors to Google Translate using the
current English page as its source. It supports 45 language codes including
English; there are no maintained per-language glossary strings, translated HTML
pages or hreflang tags to update. The revised source copy feeds the existing
translation service. No changes to language detection or URLs were needed.
Automated VM checks cover all supported codes, English/unsupported bypass,
regional fallbacks (fr-CA, zh-HK), dismissal persistence, translated-host loop
prevention and preservation of the glossary URL and fragment. These checks
verify routing, not the external service's translated wording or metadata.

### Local verification

- `node --test tests/calculation-analytics.test.cjs`: 3 passed, 0 failed.
- `node --check script.js` and `node --check lang-detect.js`: passed.
- HTML parser checks: requested title/description and matching social/schema
  fields; valid JSON-LD; one H1, 24 H2s and 25 H3s with no skipped levels.
- Compared with the original file: every table, card button, executable script,
  element ID, anchor href, linked resource and canonical URL is unchanged.
  No hreflang tags existed before this change; none were added.
- Reviewed scoped heading rules against `style.css`, including the 768px
  breakpoint. No browser screenshot/computed-style or live Google Translate
  inspection was performed; desktop/mobile rendering and translation wording
  remain manual review items before deployment.

### Unrelated findings left unchanged

- Some profile/fastener tips reuse a solid-round-bar mass formula, including
  hollow profiles and bolts/nuts; technical review is needed separately.
- Existing markup includes anchors nested inside card buttons, an out-of-table
  bolts caption and an unclosed footer list on the first profile card.
- The index section's `aria-describedby` references no existing element ID.
- The introduction's existing follow-up text mentions a search function, but
  no glossary search control was found in the page.

No Phase 2/3 work, new pages, deployment, push or tracking changes were made.
Search performance after release must be assessed separately; these local
checks do not establish ranking or click improvements.

## Glossary SEO Phase 2 - 30 December 2026

Status: completed locally for review; not deployed. Builds on the uncommitted
Phase 1 changes above. The Search Console baseline remains unchanged.

### Content review and changes

Reviewed all 23 existing cards. Changed only their H2 text, first descriptive
paragraph and existing Tip text; retained the paragraph count, emphasis wrappers,
card order and every table. Phase 1 metadata, H1, introduction and heading CSS
remain byte-for-byte unchanged. No new links, entries or calculator integration.

- I-sections: explain web/flange geometry, tapered faces and nominal size/mass
  notation; avoid presenting the table as a verified taper-flange catalogue.
- H-sections and piles: introduce UC and UBP terminology, distinguish framing
  from foundation use, and remove unsupported performance promises.
- Channels: distinguish tapered hot rolled channels from PFC; explain the
  nominal mass component of the listed three-part notation.
- Equal/unequal hot rolled angles: define EA/UA, legs and thickness; remove
  the former implication that equal legs provide uniform strength in all axes.
- Flat, square and round bars: distinguish solid cross-sections and define
  width/thickness, side length or diameter as appropriate.
- Sheet/plate: classify as flat products and explain kg/m². Slabs are explicitly
  semi-finished mill feedstock, not finished sections or concrete floor slabs.
- All seven cold-formed open profiles: distinguish plain/lipped channels,
  zeds, lipped angles, top hats and equal/unequal plain angles. Define the
  listed dimension order without claiming manufacturer interchangeability.
- SHS/CHS/RHS: expand common names, explain outside dimensions and wall
  thickness, and distinguish hollow sections from solid bars and pipe naming.
  Shape alone does not establish hot-finished versus cold-formed production.
- Bolts/nuts: identify fasteners, explain metric thread diameter and mass per
  100 pieces, and note that bolt length/product form is also required.
- Corrected in-scope explanatory tips: linear products use length in metres
  times kg/m; sheet, plate and slabs use area in square metres times kg/m².
  Replaced the inappropriate round-bar formula on hollow/cold-formed profiles
  and fasteners. These are prose changes only, not calculator changes.

Priority search terms occur in context: steel sections, hot rolled steel
sections, steel section sizes, structural steel sections and standard open steel
sections. Abbreviations are expanded in ordinary visible English text for the
existing Google Translate source flow. No hidden keyword text or new technical
specifications, grades, capacities or table values were introduced.

### Technical references and evidence map

Consulted on 30 December 2026. These references support terminology, geometry,
applications and designation conventions; they do NOT validate every existing
mass-table row. Product-specific grade/strength claims were not transferred.

| Reference | Review coverage |
| --- | --- |
| [ArcelorMittal section range](https://sections.arcelormittal.com/products_and_solutions/products_range/EN) | I/H families, tapered versus parallel flanges, channel/angle and merchant-bar classification. |
| [British Steel section range](https://www.britishsteel.co.uk/what-we-do/construction-steel/sections-product-range/) | UB, UC, UBP, PFC and EA/UA names and serial-size conventions. |
| [ArcelorMittal Orange Book: dimensions](https://orangebook.arcelormittal.com/index.php/explanatory-notes/long-products/dimensions-of-sections) | Dimensions versus nominal serial size and tabulated section mass. |
| [SCI/BCSA steel construction products](https://steelconstruction.info/topics/design/steel-construction-products/) | Flat and fabricated products, cold-forming, edge lips, secondary steelwork and hollow-section processes. |
| [Tubecon cold-formed channels](https://tubecon.co.za/technicalinfo/tubeconwikisub/ColdFormedChannels) | Press braking/roll forming, open channels, zeds and purlin applications. |
| [Macsteel cold-formed catalogue, p. 7](https://staging.macsteel.co.za/wp-content/uploads/2023/06/macsteel-trading-catalogue-2025.pdf#page=7) | Lipped channel/angle dimension and kg/m conventions; supplier-specific ranges. |
| [Tubecon top hats](https://tubecon.co.za/technicalinfo/tubeconwikisub/ColdFormedTopHatSection) | Profile geometry, roof/frame uses and varying manufacturer dimensions. |
| [ArcelorMittal 2022 annual report: key steel products](https://annualreview2022.arcelormittal.com/media/djnay3ac/arcelor-mittal-annual-report-2022.pdf) | Slabs as semi-finished feedstock; sheet/plate product uses. |
| [Macsteel square-bar data sheet](https://shop.macsteel.co.za/specsheets/SB_CQ_0004.pdf) and [ArcelorMittal SA rounds/squares](https://arcelormittalsa.com/Products/Longsteelproducts/RoundsSquares.aspx) | Solid bars, dimension conventions and fabrication/engineering applications. SA rounds/squares was available as a search-index extract; direct page access failed. |
| [Tata Steel Hybox technical guide](https://www.tatasteeluk.com/sites/default/files/pimcore_doc/tata-steel-uk-hybox-technical-guide-en.pdf) and [structural hollow sections](https://www.tatasteeluk.com/en-US/construction/products/tube/structural-hollow-sections) | SHS/CHS/RHS, outside dimensions and thickness, construction/mechanical applications. |
| [Bolts.co.uk metric dimensions](https://www.bolts.co.uk/guides-and-tips/nuts-and-bolts/metric-bolts-key-dimensions/) and [RS metric fastener guide](https://uk.rs-online.com/web/content/discrete-manufacturing/quality-inspection/measurement-metrology/guide-to-metric-bolt-sizes) | Nominal metric thread diameter, bolt length and complete fastener sizing. |

### T-section investigation - not implemented

T-sections are a relevant future glossary candidate, but two families must be
kept distinct. ArcelorMittal lists directly hot rolled equal-flange tees to
EN 10055. The Steel for Life Blue Book separately lists tees split from UB and
UC parent sections. A split tee should not be described as a directly rolled
tee, and neither should be treated as a cold-formed top hat.

Evidence: [ArcelorMittal equal-flange tee product](https://e-steel.arcelormittal.com/DE/en/Bar/Steel/Steel-Tee-Section/p/000000000002002544)
and [Steel for Life Blue Book, tee families](https://www.steelforlifebluebook.co.uk/).
These establish the product families, not confirmed South African stock or a
mass dataset suitable for this site. Recommendation: include only after the
following data has been sourced and reviewed, in a separately authorised task.

1. Decide the market, supplier and family: directly rolled equal/unequal tee
   versus split UB/UC. Confirm local availability and naming conventions.
2. Obtain a dated manufacturer catalogue with explicit size designation,
   dimension drawing, depth, flange width, web/flange thickness, radii and kg/m.
3. Identify applicable dimensional tolerances, material specification/grade
   and source edition; document whether dimensions are nominal or actual.
4. For split tees, identify the parent section and finished cut geometry,
   cutting allowance and manufacturer mass. Do not populate mass by simply
   halving a parent beam value without supporting data.
5. Retain row-level provenance and independently check units, masses and any
   section properties before publication. Obtain reuse permission if needed.

No T-section card, anchor, navigation item, mass values or calculator option
has been added. No design-capacity data is proposed in this content task.

### Verification

- `node --test tests/calculation-analytics.test.cjs`: 3 passed, 0 failed.
- `node --check script.js` and `node --check lang-detect.js`: passed.
- Parsed and compared against a snapshot of the local Phase 1 file: all 23
  entries updated; identical HTML element structure and attributes, heading
  levels, tables, card buttons, form, contact section, scripts, links and IDs.
  The complete head (metadata, canonical, social tags, JSON-LD and scoped CSS),
  main H1, introduction and existing language configuration are unchanged.
- VM checks passed for all 45 supported language codes, regional fallbacks,
  English/unsupported bypass, dismissal, translated-host guard and original
  glossary URL/fragment preservation. No language resources exist to edit.
- `git diff --check`: passed. Only glossary HTML and this document modified.
- No browser visual inspection or external translated-output review performed.
  Text may wrap differently; CSS, layout rules and interactive code are intact.
  Live Google Translate wording cannot be guaranteed by routing tests; have
  technical readers review translated terminology where needed before release.

### Outstanding findings - left unchanged

- Catalogue provenance is missing for existing tables. The taper-flange card
  includes 127 x 76 x 13, which British Steel also lists in its UB range; its
  flange classification needs supplier validation. Do not infer geometry from
  that designation alone. Other rows were not certified by this prose review.
- SHS rows show three dimensions while the existing column header suggests
  size by thickness; table headings/data were preserved as requested.
- Bolt mass rows lack bolt length/product standard; their values cannot be
  validated from diameter alone. No mass values were replaced.
- Cold-formed dimensional conventions, bend radii and material grades are not
  established by the current tables; manufacturer drawings remain necessary.
- The Phase 1 markup/accessibility/search-control findings remain open.
  The former mismatched explanatory formula tips are resolved by Phase 2.

No deployment, push, calculator links (Task 3), calculator edits, GA4 changes or
mailing list changes were performed. Review of technical table provenance and
manual desktop/mobile/translated output remains separate from local checks.

## Glossary SEO Phase 3 - 30 December 2026

Status: implemented locally for review; not deployed. Preserves the locally
completed Phase 1 and Phase 2 changes and the Search Console baseline above.

### Changes and destination behaviour

Inspected all 23 glossary entries against the actual homepage forms,
`script.js`, external `dataset.json` and embedded fallback data. Added 22
ordinary internal anchors, with descriptive labels and short selection
instructions, inside the existing Tip paragraphs. No new paragraph/card,
CSS, scripts, handlers, metadata or existing prose was changed.

Every new link uses `/#calculator-widget-home`: the canonical homepage path
plus the existing visible widget fragment. No `index.html` URLs or query
parameters. This destination opens the default Flats/Sheets tab; instructions
explicitly identify the tab and family the visitor must select. Hidden tab
fragments such as `/#steel_section` do not activate a tab and were not used.

The Sections calculator returns mass per metre, not total mass for a supplied
length. Its 16 link labels therefore say "mass per metre". Four rectangular
products use the dimension-based Flats/Sheets calculator, which takes Width,
Depth (used as thickness) and Length. Solid round/square bars use Solid Bars.
Existing Mild Steel defaults remain unchanged. Links and instructions are
plain source-page English compatible with the unchanged Google Translate flow.
No custom translation resources, routing or language selection was introduced.

All links: [homepage calculator widget](https://kilometrics.net/#calculator-widget-home).
The mapping below identifies the manual selection after opening that widget;
there is no automatic tab or family selection.

| Glossary entry | Existing calculator / manual family selection | Link label |
| --- | --- | --- |
| I-Sections (Taper Flange) | Sections / I-Section Taper Flange | Calculate I-section mass per metre |
| H-Sections (Parallel Flange) | Sections / H-Section Parallel Flange | Calculate H-section mass per metre |
| H-Section Bearing Piles | Sections / H-Section Piles | Calculate H-pile mass per metre |
| Hot Rolled Channel Sections | Sections / Channels | Calculate steel channel mass per metre |
| Hot Rolled Equal Angles (EA) | Sections / Angles Equal | Calculate equal angle mass per metre |
| Hot Rolled Unequal Angles (UA) | Sections / Angles Unequal | Calculate unequal angle mass per metre |
| Flat Bars | Flats/Sheets (dimensions) | Calculate flat bar mass |
| Hot Rolled Sheet and Flat Products | Flats/Sheets (dimensions) | Calculate hot rolled sheet mass |
| Steel Plates | Flats/Sheets (dimensions) | Calculate steel plate mass |
| Steel Slabs (Semi-Finished Products) | Flats/Sheets (dimensions) | Calculate steel slab mass |
| Square Bars | Solid Bars / Square Bar | Calculate square bar mass |
| Round Bars | Solid Bars / Round Bar | Calculate round bar mass |
| Lipped Channels (Cold-Formed) | Sections / Lipped Channels | Calculate lipped channel mass per metre |
| Lipped Zeds (Cold-Formed) | Sections / Lipped Zeds | Calculate lipped Z-section mass per metre |
| Lipped Angles (Cold-Formed) | Sections / Lipped Angles | Calculate lipped angle mass per metre |
| Cold-Formed Channels (Plain) | Sections / Cold Formed Channels | Calculate cold-formed channel mass per metre |
| Top Hats (Cold-Formed) | Sections / Top Hats | Calculate top hat section mass per metre |
| Cold-Formed Angles (Equal Legs) | Sections / Cold Formed Angles Equal | Calculate cold-formed equal angle mass per metre |
| Cold-Formed Angles (Unequal Legs) | Sections / Cold Formed Angles Unequal | Calculate cold-formed unequal angle mass per metre |
| Square Hollow Sections (SHS) | Sections / Hollow Section Square | Calculate square hollow section mass per metre |
| Circular Hollow Sections (CHS) | Sections / Hollow Section Round | Calculate circular hollow section mass per metre |
| Rectangular Hollow Sections (RHS) | Sections / Hollow Section Rectangular | Calculate rectangular hollow section mass per metre |
| Hexagon Head Bolts and Nuts | No appropriate working mass-calculator route | No link added |

### Preselection requirement - reported, not implemented

Current initialization clicks `defaultOpen` (Flats/Sheets). The application
has no URL hash/query reader for tab, bar shape or section family selection.
`openTab()` is invoked by the existing tab buttons, while `initCalculator()`
reacts to dropdown changes. A fragment alone cannot set either dropdown or
open a hidden tab. Passing invented query parameters would not work.

A future change would need validated URL-to-tab/family handling, integration
with asynchronous dataset loading, tab activation and dropdown initialization,
and suitable fallback behaviour. That would be new calculator functionality;
it has not been implemented in this phase. No generated link claims to
preselect a family.

### Unsupported/misleading routes deliberately omitted

Bolts and nuts are present in the dataset, but their numbers are per-piece
mass while the Sections renderer appends `kg/m` to all results. No fastener
calculator link was added. Supporting fastener mass needs correct unit-aware
rendering and a clearly defined quantity/product specification first.

Hot rolled sheet, plates and slabs have a similar kg/m² versus kg/m labelling
conflict in the Sections dataset/renderer. Their links instead use the
existing Flats/Sheets volume/density calculator and require all dimensions.
No table values, unit logic, dataset entries or calculator code were changed.

### Verification

- `node --test tests/calculation-analytics.test.cjs`: all 3 passed.
- `node --check script.js` and `node --check lang-detect.js`: passed.
- Tested each of the 22 added link URLs through a temporary local HTTP server:
  homepage returned HTTP 200, fragment resolves to exactly one existing visible
  calculator wrapper, required tabs/options exist and dataset requests succeed.
  The temporary server was closed after testing; no production requests needed.
- Exercised the unchanged calculator code in a Node VM with a mocked DOM:
  all 22 mappings work with external data. Selected every designation in all
  16 mapped Sections families and checked the displayed value/unit against
  that existing dataset. Verified Square Bar and Round Bar samples (10 mm,
  1 m long) return 0.785 kg and 0.617 kg, and each Flats/Sheets route returns
  78.500 kg for a 1000 by 10 by 1000 mm mild-steel sample.
- Repeated mapping checks with fallback data: 21 routes work; the existing
  fallback omits I-Section Taper Flange. Its link requires successful external
  dataset loading. The missing fallback family is reported below, not added.
- Removing exactly the 22 new anchor/instruction suffixes restores the local
  Phase 2 HTML byte-for-byte. Existing title, description, H1, headings,
  technical descriptions, tips, mass tables, anchors, CSS, scripts, form and
  other links are preserved. The bolts/nuts card is unchanged.
- `git diff --check`: passed. Modified files remain `glossary/glossary.html`
  and `ANALYTICS.md`; no calculator, tracking or translation files changed.
- HTTP/DOM and VM checks verify local targets and manual selection paths,
  not real browser clicks or visual rendering. No browser screenshot/mobile
  review or live translated-output review was performed. Existing typography
  and layout rules are untouched; added inline text may change line wrapping.

### Outstanding issues - no unrelated fixes

- Automatic tab/family preselection requires new functionality as detailed above.
- Fasteners lack an appropriate correctly labelled calculator route. Their
  data also lacks bolt length/product provenance, as recorded in Phase 2.
- The existing Sections renderer uses kg/m for sheet/plate/slab kg/m² values
  and bolt/nut per-piece values. This phase avoids those misleading routes.
- Embedded fallback data lacks I-Section Taper Flange, although the external
  dataset supports it. The I-section link works in the normal HTTP/data-loaded
  path but cannot guarantee that family when the dataset request fails.
- Existing hot rolled angle cards reuse `cold-formed-angles-equal` and
  `cold-formed-angles-unequal` IDs also used by later cold-formed cards.
  The index's `#angles-equal` and `#angles-unequal` targets are consequently
  missing. Duplicate/missing anchors also exist on the homepage. New links
  target the unique calculator wrapper and do not depend on those card IDs.
- Technical data provenance and other markup/accessibility issues from earlier
  phases remain open. No performance/ranking improvement is claimed by tests.

No deployment, push, new calculator functionality, GA4 change, mailing list
change, translation change, mass-table edit or unrelated repair was performed.

## Glossary index and card navigation - 30 December 2026

Status: implemented and tested locally; not deployed. Builds on all three SEO
phases above. This section supersedes the earlier glossary duplicate-anchor
finding; the equivalent homepage card-ID issue remains outside this task.

### Changes

- `glossary/glossary.html`: corrected the hot rolled angle header IDs to
  `angles-equal` and `angles-unequal`. All 23 existing index fragments now map
  one-to-one to unique glossary cards. The two cold-formed angle IDs remain
  unchanged and now identify only their intended cold-formed cards.
- `script.js`: added `initGlossaryNavigation`, enabled only when the glossary
  `#index` exists, after the existing accordion click handlers are installed.
  Fragment navigation calls the existing header click handler only if the
  target is closed. This preserves the current one-open-card behaviour,
  display changes, plus-icon rotation and CSS animations. No second expansion
  implementation or changes to the existing accordion handler were introduced.
- Index links retain their existing hrefs. Plain primary clicks use native
  `location.hash` history; reselecting the same fragment reopens a manually
  closed card or leaves an already-open card open without an extra history entry.
  Ctrl/Cmd/Shift/Alt and non-primary clicks retain native browser handling.
- Initial page load and `hashchange` (including Back/Forward) open the matching
  card. After expansion, the card wrapper scrolls smoothly into view on both
  axes on the next animation frame. A stale queued scroll cannot select a
  different card after rapid fragment changes.
- Returning to the empty fragment restores the default collapsed state.
  Initial missing, unknown, non-card or malformed fragments open no cards;
  non-card hashes retain their ordinary navigation and do not select a card.
- Prevented the glossary header's existing nested `href="#"` label from
  clearing the current fragment when the user manually toggles a card. Manual
  header toggling remains available and does not rewrite the selected fragment.
- `tests/glossary-navigation.test.cjs`: regression coverage uses the real
  DOMContentLoaded accordion handler with a mocked DOM, browser history and
  animation-frame queue. No browser automation dependencies were added.

### Verification

`node --test tests/*.test.cjs`: 10 tests passed (3 existing calculator/analytics
checks and 7 new navigation tests). New coverage includes all 23 direct-load
fragments, all 23 index selections, repeated/already-open selections, reopening
manually closed cards, backward/forward traversal through all entries and the
unfragmented index, decoded/malformed/unknown hashes, modified clicks, header
label behaviour, rapid navigation and unchanged non-glossary manual toggling.
`node --check script.js` and `git diff --check` passed.

Real Chrome UI checks used a temporary localhost HTTP server:

- Desktop window: default collapsed index; selecting Channels updated the URL
  to `#channels`, expanded its description/table, rotated the plus to a cross
  and scrolled the card into view horizontally. Back restored the unfragmented
  collapsed index; Forward reopened Channels.
- Mobile emulation: Chrome iPhone 16 viewport, 393 by 852 CSS pixels. Repeated
  index selection of the already-open Channels fragment kept it open and
  scrolled its header/content into view vertically.
- Direct URL and reload of `#cold-formed-angles-equal` expanded the correct
  cold-formed card, distinct from the corrected hot rolled angle target.
  Mobile Back/Forward switched between Channels and that cold-formed angle
  card with matching fragments and visible content.
- Accessibility-tree and screenshot checks confirmed visible expanded content
  and the existing desktop/mobile layouts. This was Chrome device emulation,
  not physical-device testing; exhaustive 23-entry coverage is automated.
- Closed the test tab, closed DevTools and stopped the temporary HTTP server.

Byte comparison against the local Phase 3 HTML confirms that only the two
angle IDs changed: technical content, calculator links, metadata, layout and
styles are unchanged. Removing the new helper and its initialization call
restores the previous shared `script.js` exactly. Calculator logic, GA4,
translation and mailing list functionality were not edited.

### Outstanding issues

The homepage's duplicate angle IDs and earlier technical-data/markup findings
remain unchanged. Browser testing also encountered Chrome's optional local
DevTools-discovery JSON request returning 404; it is not required for site
navigation and no file was added. No deployment or push was performed.

## Approved site metadata alignment - 30 December 2026

Status: implemented locally for review; not deployed. Applied only the approved
metadata wording to Homepage, About, Privacy and Terms. The previously optimised
glossary file, its metadata and its existing navigation changes are untouched.

### Final metadata

| Page | Title | Meta description |
| --- | --- | --- |
| Homepage | Steel Mass Calculator – Bars, Plates & Sections &#124; Kilometrics | Estimate steel mass from dimensions for flat products and solid bars, or look up section mass per metre. Free tools and reference tables from Kilometrics. |
| About | About Kilometrics &#124; Steel Mass Tools & Reference Tables | Learn about Kilometrics, a free resource for steel mass calculations and section tables for quantity surveyors, engineers, fabricators and builders. |
| Privacy | Privacy Policy &#124; Kilometrics | Read how Kilometrics uses cookies, analytics and third-party services, and find privacy information and contact details. |
| Terms | Terms and Conditions &#124; Kilometrics | Read the terms for using Kilometrics, including reference-only calculations, content use, third-party links, disclaimers and limitations of liability. |

Each page's Open Graph and Twitter title/description now matches its HTML
metadata. Relevant WebPage/AboutPage JSON-LD names and descriptions also match.
The homepage WebApplication is named "Kilometrics Steel Mass Calculator" and
uses the revised homepage description. WebSite name, schema types, URLs,
canonical tags, Open Graph types, existing images and other properties remain
unchanged. No new images or dependencies were introduced.

### Heading semantics with identical visible wording

On the four updated pages only, the contact-section "Kilometrics" heading is
now H2 instead of a second H1; its "Get In Touch" and "Stay connected" labels
are H3 instead of H5. Main headings, subtitles and all body wording remain
unchanged, including the homepage's "Kilometrics" main H1 and its existing
subtitle. This does not apply the audit's proposed visible heading rewrites.

`style.css` extends the two existing `#contact h1` selectors to
`#contact :is(h1, h2)` (including the mobile breakpoint) and the existing
`#contact h5` selector to `#contact :is(h3, h5)`. All declarations, style values,
selector specificity, ordering and responsive breakpoints remain unchanged.
The original tags still match, preserving compatibility with existing pages.
No layout, typography, colour, animation or interaction values were changed.

Files changed by this task: `index.html`, `about/about.html`,
`privacy/privacy.html`, `terms/terms.html`, `style.css`, `ANALYTICS.md`.
Earlier uncommitted glossary, script and navigation-test changes were preserved.

### Verification

- `node --test tests/*.test.cjs`: 10 passed, 0 failed, including the existing
  calculator/analytics and glossary navigation tests.
- `node --check script.js` and `node --check lang-detect.js`: passed.
- Parsed all four updated pages: exact approved titles/descriptions, matching
  social metadata, valid and aligned JSON-LD, and one remaining H1 per page.
- Compared against a pre-change snapshot: complete body markup is identical
  except the three contact heading tags per page. All visible words, forms,
  calculator markup, tables, links, IDs and executable scripts are unchanged.
- Confirmed all five canonical tags unchanged. Glossary HTML, `script.js`,
  `lang-detect.js` and `dataset.json` are byte-identical to their pre-task state.
- Verified CSS differs only by the three selector extensions above; no style
  declarations or breakpoint values changed.
- Chrome before/after screenshot review of the shared contact headings on the
  homepage: desktop and iPhone 16 emulation at 393 by 852 CSS pixels matched
  in size, spacing, typography and layout. A hard refresh was needed to clear
  cached CSS during the local check. No physical-device or exhaustive browser
  matrix testing was performed; all four pages share the verified rules.
- Used a temporary localhost server with a pre-change HTML snapshot for the
  comparison; closed the comparison tab/DevTools and stopped the server.
  Removed temporary comparison data afterwards.
- `git -c core.whitespace=cr-at-eol diff --check`: passed. Privacy and Terms
  already have CRLF line endings committed in Git; this check recognises those
  existing endings instead of reporting carriage returns as trailing spaces.
  Their original line endings were preserved.

### Separate outstanding tasks - documented only

1. **Privacy policy accuracy:** reconcile the claim that Kilometrics does not
   directly collect or solicit personal identification data with the mailing
   list's email field and submission to a Google Apps Script endpoint. Review
   and document the actual data flow and practices before proposing policy
   wording. No policy body text, form or submission code changed here.
2. **About page accuracy:** correct the description of bespoke hollow-section
   calculations by material/dimensions; current hollow-section functionality
   is a predefined designation lookup. Review precision/structural-use claims
   against actual supported capabilities. No About body text changed here.
3. **Missing glossary search:** the glossary says "use the search function"
   but has no search/filter control. Decide separately whether to correct that
   sentence or implement search. Neither action is part of this metadata task.

Other previously recorded data, anchor and markup findings remain open unless
explicitly resolved by an earlier entry. No deployment, push, calculator/form
logic, analytics or translation changes were performed.

## Read-only multilingual SEO audit - 31 December 2026

Status: audit completed; recommendations await approval. Only this documentation
was edited. No website code, URLs, translation service, language preferences,
calculator, analytics, forms or deployment were changed.

### Principal conclusion and scope

Kilometrics currently offers visitor-facing translation through Google Translate,
not 45 maintained, indexable language versions of its website. The implementation
lists 45 language codes INCLUDING English: 44 non-English translation targets.
The source HTML and owned canonical URLs remain English on all five pages.

Reviewed the local working tree, live HTTP responses and current Google Search
Central documentation. Live production is still the older version: its glossary
H1 is "Index" and its title is "Steel Section Index and Mass Tables | Kilometrics".
The recent local glossary and metadata improvements have NOT been deployed, as
requested. Consequently, live proxy tests cannot establish how the unpublished
revised glossary descriptions will translate.

### Per-page findings

All five local pages load the same `lang-detect.js`, declare `lang="en"`, have
self-referencing English canonicals and contain no hreflang tags. Live pages
returned HTTP 200 without redirects, with meta robots `index, follow`, no
X-Robots-Tag header and no Link-header language alternates.

| Page | English canonical | Initial French proxy result | Source / translation SEO finding |
| --- | --- | --- | --- |
| Homepage | https://kilometrics.net/ | HTTP 200; robots none | English source; no owned French version; calculator rendering still needs translated-browser QA. |
| About | https://kilometrics.net/about/about.html | HTTP 200; robots none | English source; no maintained translated metadata or content. |
| Glossary | https://kilometrics.net/glossary/glossary.html | HTTP 200; robots none | English source; live proxy uses older glossary, not locally optimised technical descriptions. |
| Privacy | https://kilometrics.net/privacy/privacy.html | HTTP 200; robots none | English source; translation wording not reviewed; previously recorded policy accuracy task remains open. |
| Terms | https://kilometrics.net/terms/terms.html | HTTP 200; robots none | English source; translation wording not reviewed; no separate indexable language version. |

### 1. Browser detection and translation flow

The script reads `navigator.language`, falls back to `navigator.userLanguage`
and then English, trims/lowercases the result, and generally reduces regional
locales to the primary language. It does NOT inspect the user's ordered
`navigator.languages` list. English and unsupported languages bypass the prompt.

For a supported non-English locale, `window.confirm` asks whether to translate.
Only acceptance navigates to Google's translation URL, with `sl=en`, target
`tl`, and the full encoded current URL including any fragment. This is a
confirmation-based offer, not unconditional automatic translation. The prompt
sentence itself is English; only the displayed language name is localised.

Node VM tests exercised every configured code on every page (225 combinations),
checking both acceptance and dismissal. Expected prompt/redirect/bypass behaviour
passed, including URL and fragment encoding. This verifies URL generation, not
successful translation or linguistic correctness in all 44 target languages.
Legacy-language and missing Intl.DisplayNames fallbacks also passed.

Verified edge cases and limitations:

- `fr-CA` maps to `fr`; `zh-TW` and `zh-HK` map to Traditional Chinese.
- `zh-Hant` and `zh-MO` incorrectly map to Simplified Chinese under the current
  broad Chinese fallback; Norwegian `nb-NO` and `nn-NO` are not recognised
  although the list includes `no`.
- A preferred supported language later in `navigator.languages` is ignored
  when the first browser language is English or unsupported.
- Storage access is not caught. A simulated localStorage SecurityError stops
  the translation script before it can offer translation. English page content
  is still present; this is not evidence that the whole site becomes unusable.
- The loop guard matches only `translate.google.com`. Observed translated views
  use `kilometrics-net.translate.goog`, which the guard does NOT match. A VM
  execution using that hostname and a French browser locale prompts again.
  A real repeated-prompt/redirect loop is a conditional risk, not confirmed:
  it depends on the proxy's execution of the original script and storage access.

### 2. URL accessibility

Accepted source URLs redirect through `translate.google.com/translate` to
language-parameter URLs on `kilometrics-net.translate.goog`, for example:
https://kilometrics-net.translate.goog/glossary/glossary.html?_x_tr_sl=en&_x_tr_tl=fr&_x_tr_hl=en-GB

These are distinct visitor-accessible third-party proxy URLs, not owned,
maintained language URLs under kilometrics.net. Initial French requests for
ALL five pages returned HTTP 200. Their accessibility depends on Google's
proxy and is not guaranteed: subsequent requests encountered HTTP 429.
No proxy URL was added to the site, canonical configuration or sitemap.

### 3. Crawlability and indexing

Every successful translated proxy response inspected supplied BOTH
`X-Robots-Tag: none` and `<meta name="robots" content="none">`.
Google defines `none` as equivalent to `noindex, nofollow`. These proxy views
therefore instruct search engines not to index them. The HTTP 200 status does
not override that instruction. This audit did not use Search Console URL
Inspection and does not claim to have checked Google's actual indexed records.

The English source is accessible and indexable in configuration; indexing is
not guaranteed. No owned alternative-language pages were found. Google's
locale-adaptive guidance also explains why language-dependent presentation
alone does not ensure discovery of all language variants.

Separate unrelated crawl finding: live `/robots.txt` returned 404. The local
repository instead has `robot.txt` (singular). A missing robots.txt does not by
itself block crawling, but instructions in that differently named file are not
the standard robots.txt endpoint. No rename or repair was made. The local
sitemap contains five English URLs only, no language alternates, and old
lastmod values (2025-08-11).

### 4. Hreflang

No hreflang annotations were found in any of the five local/live HTML pages,
the inspected live HTTP Link headers or the local sitemap. This is consistent
with the absence of maintained language counterparts; it is not a broken
45-language hreflang implementation waiting for tags alone.

Do NOT add 45 language tags pointing to the same English URL or to these
noindex proxy views. Hreflang requires real equivalent language pages with
correct reciprocal and self references. It does not translate content or make
an otherwise non-indexable URL indexable.

### 5. Canonicals

Each source page has its correct self-referencing English canonical. Successful
proxy responses retain that English canonical. This is appropriate for the
present English-source/translation-view arrangement, but it provides no
independent language indexing. The proxy's robots none is already a decisive
indexing limitation; changing canonicals alone cannot solve it.

If maintained translated pages are approved later, each should normally have
its own language-page canonical, not all canonicalise to English. Keep current
English canonicals and URLs intact until such a separate implementation is
approved and reviewed.

### 6. Metadata, headings and glossary translation

Successful proxy responses initially retained the English HTML title,
description, social metadata, primary heading and `html lang="en"`; the target
language appears in translation parameters. This is an observation of raw
response HTML, NOT proof of what the browser displays after translation JS.
There are no maintained per-language titles, descriptions or glossary resources
in the repository.

No rendered translation quality pass is claimed. Browser interaction testing
could not proceed: Chrome automation repeatedly reported active user input and
rejected interaction. The audit did not take over the window, change browser
language settings, accept prompts or alter stored language preferences.
Web-reader access to the translation entry URLs also failed, while direct HTTP
requests succeeded. No other translation provider or bypass was introduced.

Technical terminology such as mass versus weight, tapered versus parallel
flanges, lipped channels, SHS/RHS/CHS, nominal dimensions and kg/m versus kg/m²
needs language-specific review by a technical reader. The improved unpublished
glossary content has not been tested through the production translation proxy.

### 7. Manual language choice and preference persistence

There is no site-owned language selector or language-reset control on any of
the five pages. The script stores only `kilometrics-lang-prompt-dismissed=true`
when the visitor declines. That suppresses later prompts across pages on the
same origin, even if the browser language later changes. A selected target
language or acceptance preference is not stored by the site.

Successful proxy HTML rewrote the About link to the same proxy with the current
`_x_tr_tl` parameter, providing evidence that ordinary proxied links can carry
the target language forward. This does not establish end-to-end navigation,
manual switching, persistence after closing the browser or all dynamic links.
Google's own translation controls, if rendered, are external UI; their switching
and persistence could not be verified. Returning to the English origin, opening
a fresh direct English link or moving between storage origins is not covered
by a site-owned language preference.

### 8. Numerical values, units and calculators

For every successful response in the 20-case language sample, all 466 raw table
cell strings matched its English live source. This is a raw-response preservation
check, not a rendered proof that translation never changes values or units.
No `translate="no"` or `notranslate` protections were found in the five local
pages. Units, designations, numerical tables and abbreviations are not explicitly
protected by site markup.

The homepage contains 36 static options without explicit value attributes,
including material, bar-form and unit labels. Calculator logic uses English
material values as density-map keys and English bar-form names in a switch;
section dropdowns populated by JavaScript explicitly assign dataset keys as
option values. If translation changes implicit option values, static selections
could fail to match the calculator's expected keys. This is a source-level
fragility, not a confirmed translated-browser malfunction. The translation
script itself does not edit formulas or dataset numbers.

Existing 10 calculator/analytics/navigation tests passed in the original English
mocked environment. They do not verify translated DOM values, translated form
labels, decimal entry, right-to-left layout, output units or live proxy execution.
The existing sheet/plate/slab and fastener unit-label issues recorded in Phase 3
must not be misattributed to translation.

### Test record and limits

- Local source: all five HTML pages, shared translation/calculator code,
  sitemap and robots-file naming inspected without modification.
- Live English: all five canonical pages HTTP 200, English language declarations,
  index/follow metadata, matching source canonicals and no language alternates.
  Shared live translation script matches the local logic (line endings differ).
- Translation routing: 225 language/page combinations, each exercised for
  acceptance and dismissal; additional regional, storage and proxy-host cases.
- Initial French proxy sample: 5/5 HTTP 200, all with robots none and English
  canonicals. A later 20-case matrix covered fr/af/ar/zh-TW across five pages:
  8 HTTP 200 and 12 HTTP 429. French Terms succeeded initially but was 429 on
  repeat. No retry flood or workaround was attempted after rate limiting.
- All 8 successful matrix responses retained English initial headings,
  descriptions, all 466 table cells and rewritten language-carrying About links.
  No Traditional Chinese request in that matrix succeeded.
- Existing `node --test tests/*.test.cjs`: 10 passed, 0 failed.
- Live rendered translation, all-language linguistic accuracy, manual selector
  behaviour, translated calculator functionality and mobile/RTL layout remain
  UNVERIFIED; they must not be represented as passing tests.

### Recommendations awaiting approval

| Priority | Recommendation | Cost / intended outcome |
| --- | --- | --- |
| 1 - visitor functionality | Keep the existing Google Translate service; propose a visible manual language choice/reset, save an explicit target preference with a safe fallback, correct regional mapping and proxy-host guards, and handle blocked storage. | No new translation service; small code changes. Improves visitor control, not multilingual indexing. |
| 1 - technical correctness | Propose stable explicit option values and narrow translation exclusions for numbers, units, designations and required technical abbreviations; preserve translated explanatory prose. | Small implementation/review effort; reduces dependence on translated label text. Requires translated-browser regression tests before release. |
| 1 - validation | Complete a manual language QA matrix: French/Afrikaans, Arabic or another RTL language, Simplified and Traditional Chinese, and one Indic language. Check all five pages, internal links, preferences, headings/metadata, calculator inputs/results and mass-table cells. | Free tools; technical/native-reader time is the main cost. Use known English calculation samples for comparison. |
| 2 - real multilingual SEO | If search demand justifies it, pilot reviewed static translations of Homepage and Glossary in one or two languages, using existing hosting/repository tooling. Keep current English URLs; approve any proposed additional locale URLs separately. | Hosting can stay free/low cost; translation review and keeping versions synchronised are ongoing costs. No need for 44 full language editions initially. |
| 2 - locale metadata | For approved maintained pages, publish translated titles/descriptions/headings and HTML content, appropriate lang/direction, self canonicals, crawlable language links and reciprocal hreflang plus a deliberate x-default fallback. Include only real language counterparts in the sitemap. | No paid SEO plugin needed; makes owned pages discoverable and eligible for language-specific indexing, without guaranteeing rankings. |
| 3 - expansion | Expand only with demand and maintenance capacity. Review Privacy/Terms translations after the existing English accuracy tasks, and track translation freshness and technical terminology per locale. | Avoids multiplying inaccurate or stale content across 44 targets. |
| Separate housekeeping | Review robots.txt naming and sitemap lastmod accuracy in a separately authorised task. | Low effort; no change made by this audit. |

Do not market the current setup as 45 indexable language versions, add hreflang
for nonexistent counterparts, remove the English canonicals speculatively or
try to override Google's proxy robots directives. Visitor translation and a
small set of maintained SEO language pages can coexist if separately approved.

### Primary references

- [Google: managing multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- [Google: crawling locale-adaptive pages](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages)
- [Google: localised versions and hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google: robots metadata and X-Robots-Tag](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)

Audit complete with the test limitations above. Await approval for any code,
content, language-URL or infrastructure changes. No deployment or push.

## Non-visible multilingual visitor improvements - 31 December 2026

Status: implemented locally for review; not deployed or pushed. Retains the
existing Google Translate service and confirmation prompt. These changes improve
visitor translation, not multilingual indexability; no language selector,
hreflang, dedicated translated page, paid service or dependency was introduced.

### Browser detection, preference and failure handling

`lang-detect.js` now:

- Checks the ordered `navigator.languages` preferences, then the existing
  browser/legacy language fallbacks. The first supported preference wins;
  English remains a supported choice and the fallback for unsupported locales.
- Handles regional variants, underscores and case. Chinese script tags take
  priority over regions: Hant/TW/HK/MO use zh-TW; explicit Hans uses zh-CN.
  Norwegian nb/nn resolve to no; legacy iw/in resolve to he/id. The configured
  list remains 45 codes INCLUDING English, not 45 non-English translations.
- Retains the original confirmation wording for the initial non-English offer.
  Acceptance saves `kilometrics-preferred-language`; rejection saves English
  and preserves compatibility with `kilometrics-lang-prompt-dismissed`.
  A remembered accepted language is used without repeating the prompt on a
  different page. A remembered English choice bypasses translation.
- Uses session storage first when reading preferences, with local storage for
  persistence across visits. Writes both where available. Invalid preferences
  are ignored. Old dismissal records continue to keep the site in English.
  Session preference precedence also permits a more recent session choice to
  survive a failed local-storage write.
- Catches storage read/write/getter failures. If both stores are blocked, the
  page still works and translation can be accepted for that visit; persistence
  across full document loads cannot be guaranteed without usable storage.
- Returns immediately on translate.google.com, translate.goog and subdomains
  ending in .translate.goog, before preference reads or prompts. Translated
  documents are never deliberately sent back through the proxy.
- Records a page/language attempt for five minutes in available storage and
  keeps an in-memory same-document guard. Fragment-only changes share the same
  attempt signature. Back/refresh after a failed or abandoned attempt therefore
  leaves English available rather than repeatedly redirecting that page.
  A different page can still use the saved language, and retries can occur
  after the cooldown. No source URL or fragment is rewritten by this guard.
- Skips translation when the browser explicitly reports offline, ignores
  non-HTTP(S)/invalid URLs and catches blocked confirmation/navigation calls.
  The English page remains available for those locally detectable failures.

Important limitation: after top-level navigation to Google's external origin,
Kilometrics cannot inspect that page's HTTP status or automatically recover
from its 429/error screen. No unreliable CORS probe, paid API, external health
service or new visible error UI was added. Browser Back provides English, with
retry suppression as described above. There is no guarantee of persistence
across origin changes or completely blocked storage. The existing proxy's own
link rewriting carries target-language parameters while browsing its pages.

### Translation protection and calculator stability

All five HTML pages now provide `translate="no"` plus the recognised
`notranslate` class on mass-table data cells. Each page's 466 data cells retains
its exact original text; section designations, sizes, decimals and mass values
remain unchanged. Table headings and explanatory prose remain translatable,
with narrow inline exclusions for numeric tokens, unit symbols and existing
technical abbreviations such as SHS/RHS/CHS/PFC/UC/UBP. No CSS rules were added.

The homepage additionally protects numeric inputs, unit selectors, the section
designation selector and all seven numeric result containers (including their
unit symbols). Its 36 formerly implicit static option values are now explicit
and equal to their original English values. Material/bar-form display labels
can translate without changing the density keys, bar-form switch values or unit
conversion keys. Dynamic section options already use explicit dataset values;
protecting their parent designation selector covers newly generated options.

No formula, dataset, result formatting, validation, analytics event, form or
calculator JavaScript changed. `script.js`, `style.css` and `dataset.json` are
byte-identical to the pre-task snapshot. Complete heads of all five HTML pages
are also byte-identical: titles, descriptions, social/schema metadata,
canonical URLs and tracking tags were preserved.

Removing only the new translation attributes/classes, inline protection spans
and formerly implicit option values restores each original HTML file exactly.
This verifies that English visible wording, links, IDs, table data, headings and
layout markup were preserved. No unrelated content correction was included.

### Automated verification

- `node --test tests/*.test.cjs`: 19 passed, 0 failed. This includes all 10
  existing calculator/analytics/navigation tests and 9 new translation tests.
- `tests/language-routing.test.cjs`: all 225 configured language/page routing
  combinations (45 codes by five pages). English bypasses; all 44 target codes
  preserve the source URL, query and fragment in Google's existing entry URL.
  Non-English cases also exercise rejection and the stored English preference.
- Additional routing tests cover preference persistence across all five pages,
  script/region variants, unsupported ordered preferences, legacy dismissal,
  malformed records, local/session/getter failures, proxy hosts, repeated
  execution, page cooldown/expiry, offline, prompt/navigation failures and file
  URLs. No calls to Google are made by these tests.
- `tests/translation-protection.test.cjs`: shared script inclusion on all five
  pages, every table cell protected, no blanket body exclusion, stable static
  options, protected inputs/units/results and simulated translated display
  labels with original calculator values.
- Calculation samples: 1000 by 10 by 1000 mm mild-steel rectangular material
  returns 78.500 kg / 0.079 t; 10 mm solid bars, 1000 mm long, return 0.617 kg
  round, 0.785 kg square and 0.510 kg hexagonal. Every designation in each
  existing linear Sections dataset family returns its original value in kg/m.
  These verify unchanged computation, not independent certification of table
  accuracy. Existing non-linear unit-label issues remain outside this change.
- `node --check lang-detect.js`, `node --check script.js` and
  `git -c core.whitespace=cr-at-eol diff --check`: passed. Existing committed
  CRLF line endings are recognised; no new tooling/dependencies were added.

### Real browser checks - verified versus limited

Local unpublished pages were served temporarily on localhost. Chrome's existing
built-in Google Translate controls were used for a diagnostic French translation
of the modified homepage and glossary. This uses Google translation with the new
markup; it is NOT the same end-to-end entry mechanism as the site's proxy URL.
No browser language setting, site selector or translation service was added.

Verified on the modified local HTML:

- Desktop: entered 1000/10/1000 mm and calculated 78.500 kg, 0.079 t and
  173.063 lbs. After French translation, material labels displayed "acier doux"
  and the Calculate button displayed "Calculer"; recalculating returned the
  same values. The protected input numbers and mm units remained unchanged.
- Mobile emulation: iPhone 16, 393 by 852 CSS pixels. The translated homepage
  retained those values/units and recalculated successfully with French labels.
  Existing responsive styling was retained; longer translated labels can wrap.
- Local glossary Channels: French heading/prose translated; designation
  "100 x 50 x 11", value "10.6", PFC and kg/m remained intact. Checked desktop
  and mobile presentations and reselecting the translated index fragment.
  This is a representative technical-preservation check, not a language-quality
  certification for all glossary entries or all configured languages.

Separate existing-proxy smoke checks:

- The production homepage rendered in French through
  translate.google.com -> kilometrics-net.translate.goog on desktop.
- The production glossary proxy rendered French at mobile width with retained
  translation parameters. A subsequent mobile interaction displayed Google's
  unsupported-form notice; a complete proxy navigation journey was not verified.
- These production responses do not establish that the local changed script and
  protection markup are deployed. No deployment was performed for testing.
- The full modified proxy flow cannot be certified before publication: Google's
  remote website proxy cannot fetch private localhost. Proxy-side errors and
  Google UI handling are outside the local script's control. Prior audit rate
  limits remain relevant, but no new 429 claim is made for these browser checks.
- No Arabic/RTL, Indic, Chinese or full 44-language rendered test pass is claimed.
  Those live linguistic/layout checks remain follow-up review items. Routing
  coverage for their configured codes is automated and passed.

Closed the test tab/DevTools and stopped the temporary local server. The
comparison snapshot was removed after preservation verification.

### Outstanding and unrelated issues - not fixed

- Google proxy views remain unsuitable as indexable language versions; no
  hreflang or canonical workaround was attempted. This is still visitor
  translation, not a multilingual SEO page architecture.
- External proxy error screens cannot be auto-detected after navigation.
  Persistence across Google's origin and unavailable storage remains limited.
- The existing confirmation sentence is English, and no visible reset or
  selector was introduced. Stored explicit preferences take precedence until
  their storage is cleared; legacy dismissals retain their existing effect.
- Google translation still makes terminology/branding mistakes: the diagnostic
  French view translated "Kilometrics" as "Kilomètres" and interpreted some
  flat/sheet wording as fabric. Existing source wording was not edited; a
  reviewed technical translation remains a separate task.
- Previously recorded Privacy policy inconsistency, About accuracy, missing
  glossary search, robots.txt/sitemap housekeeping, table provenance and
  non-linear Sections unit-label findings remain open. No unrelated repairs.

Files changed: `lang-detect.js`, all five existing HTML pages, the two new test
files and this document. No new visible controls, stylesheet changes, paid
services, dependencies, language pages, canonical/SEO changes or deployment.
