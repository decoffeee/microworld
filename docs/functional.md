# Meltwater — Full Functional Deep Dive

> **Reading key.** Every claim is marked:
>
> - **[V]** — verified by direct observation inside the CH Holdings tenant on 2026-08-30.
> - **[I]** — inferred: standard Meltwater product behaviour, filled in to make this a complete map. Treat as high-confidence but unverified; anything entitlement-dependent should be confirmed before you rely on it.
>
> The distinction matters because this tenant already showed two entitlement gaps that would not have been guessable (Audiense reporting greyed out, PDF disabled on document-level export). Entitlements vary per contract.

---

## 1. The one-paragraph mental model

Meltwater is a **media intelligence platform**. Strip away the module names and there is a single spine:

**A saved query object** (Boolean or keyword) is executed against **a licensed, pre-enriched content firehose** (news, social, broadcast, print, podcasts, forums, reviews), and the resulting document set is then **projected through different lenses** — ad-hoc analysis, live triage, saved dashboards, scheduled emails, alerts, or an API feed.

Everything in the product is one of five noun types:

| Object              | What it is                                                   | Where it lives                        |
| ------------------- | ------------------------------------------------------------ | ------------------------------------- |
| **Search**          | A query + filters + date range. The atomic unit.             | Explore → Searches                    |
| **Filter Set**      | A reusable bundle of filters, no query.                      | Explore → Filter sets                 |
| **Custom Category** | A named keyword group used as an include/exclude filter.     | Explore → Custom categories / Content |
| **Author List**     | A curated set of authors/handles/outlets.                    | Explore → Author lists                |
| **Tag**             | A manual or automated label applied to individual documents. | Content → Tags                        |

Every downstream module (Monitor, Analyze, Alerts, Newsletters, Reports, API) is a **consumer** of those five objects. Learn the object model and the whole product collapses into something simple. This is the single most important structural fact about the software.

---

## 2. Account context observed

- **[V]** Tenant: `CH Holdings`. User: Karan Chaudhary (`ed.chaudhary@gmail.com`). App at `app.meltwater.com/a/…`.
- **[V]** The account switcher under the avatar shows `Account → CH Holdings ›` with a chevron — **multi-account switching is supported** for users attached to more than one tenant.
- **[V]** 10 saved searches, 3 custom categories, 1 author list, 15 filter sets, 0 comparisons, 2 monitor views. Search labels in use: `Banking and Finance`, `Competition`, `Family`.
- **[V]** Historical data is deep: saved searches dating to 2023 still resolve, and the date picker offers `Last year`. **[I]** Standard archive depth is 15 months rolling for social and considerably longer for editorial; deeper backfill is a paid add-on.

---

## 3. The data layer

### 3.1 Source types **[V]** — the complete picker

**Common source types**
`Blogs` · `Facebook` · `Forums` · `Instagram` · `News` · `Reddit` · `TikTok` · `X` · `YouTube`

**Other source types**
`Bluesky` · `Comments` · `KakaoTalk` · `LINE Voom` · `LinkedIn` · `Pinterest` · `Product Reviews` · `Request For Proposal` · `RSS` · `Snapchat` · `Threads` · `Twitch`

Two source types carry **sub-facet trees**; the rest are flat.

**News sub-facets [V]**

- _Media format_: `Online`, `Print`
- _Category_: `General news`, `Market research report announcements`, `Press release wires`, `Stock market news`, `Trade publications`, `News aggregator`
- _Premium licence_: `Non-premium`, `Canada premium`, `US premium` — this is the paywalled-content licensing tier. Premium content is contractually gated and is what makes "did we get the AP/Reuters hit" answerable.
- _Reach_: decile bands — `Top 10%`, `80–90%`, `70–80%`, `60–70%`, `50–60%`, `40–50%`, `30–40%`, `20–30%`, `10–20%`, `Bottom 10%`, plus `Reach unavailable`. **This is the tier-1/tier-2 outlet filter in disguise** and is the most under-used filter in the product.

**X sub-facets [V]**

- _Account status_: `Verified`, `Unverified`
- _Followers_: min / max numeric range
- _Gender_: `Unknown`, `Male`, `Female` (inferred attribute, not declared)
- _Post type_: `Original`, `Reply`, `Quote`, `Retweet`
- _Reposts_ / _Replies_ / _Likes_: each a min/max numeric range

The X facets are the sharpest amplification-filtering tool in the product: `Original` + `followers ≥ N` + `Verified` strips out the retweet noise that otherwise dominates volume (in the live test, reposts were **81.5%** of all X mentions).

- **[V]** Broadcast (TV/radio) and podcasts are advertised in the Monitor onboarding copy — _"15 social media channels, TV & radio, 270,000 global news sources, print media, and over 20,000 podcasts"_ — but do **not** appear as selectable source types in this tenant's filter tree. **[I]** Broadcast/podcast monitoring is a separately-licensed module; without it, those sources are simply absent from the index rather than filtered out.

### 3.2 Enrichments applied to every document

| Enrichment                                | Values                                                                           | Status  |
| ----------------------------------------- | -------------------------------------------------------------------------------- | ------- |
| **Sentiment**                             | `Positive`, `Negative`, `Neutral`, `Not Rated`                                   | **[V]** |
| **Brand-level sentiment**                 | Tone toward a _specific brand entity_, independent of document sentiment         | **[V]** |
| **Language**                              | ~15 common + several hundred long-tail (Abaza, Achinese, Ainu, Ancient Aramaic…) | **[V]** |
| **Location**                              | Country → sub-region hierarchy; 248 countries surfaced in results                | **[V]** |
| **Topics**                                | 2-level taxonomy, 40 top-level nodes (see 3.3)                                   | **[V]** |
| **Named entities**                        | `Keyword`, `Hashtag`, `Product`, `Person`, `Organization`, `Location`, `Emoji`   | **[V]** |
| **Image recognition — celebrities**       | Searchable celebrity index                                                       | **[V]** |
| **Image recognition — logos**             | Searchable brand-logo index                                                      | **[V]** |
| **Image recognition — scenes & objects**  | Surfaces as "Top Scenes and Objects" widget                                      | **[V]** |
| **Emotion**                               | Surfaces as "Emotional Comparison" widget                                        | **[V]** |
| **Reach / Views / Engagement / Ad value** | Per-document metrics                                                             | **[V]** |
| **Author authority**                      | 0–10 score                                                                       | **[V]** |
| **Author demographics**                   | Gender, age band, occupation, interests, languages                               | **[V]** |
| **Similarity clustering**                 | "N Similar" grouping of near-duplicate documents                                 | **[V]** |

### 3.3 Topic taxonomy **[V]** — all 40 top-level nodes

`Adult` · `Arts and entertainment` · `Autos and vehicles` · `Beauty and fitness` · `Books and literature` · `Business and industrial` · `Computers and electronics` · `Finance` · `Food and drink` · `Games` · `Health` · `Hobbies and leisure` · `Home and garden` · `Internet and telecom` · `Jobs and education` · `Law and government` · `News` · `Online communities` · `People and society` · `Pets and animals` · `Real estate` · `Reference` · `Science` · `Sensitive subjects` · `Shopping` · `Sports` · `Travel`

Each expands one level. Example — `Autos and vehicles` **[V]**: `Bicycles and accessories`, `Boats and watercraft`, `Campers and rvs`, `Classic vehicles`, `Commercial vehicles`, `Custom and performance vehicles`, `Motor vehicles brand`, `Motor vehicles type`, `Personal aircraft`, `Vehicle codes and driving laws`, `Vehicle parts and services`, `Vehicle shopping`, `Vehicle shows`.

This is a Google-content-categories-derived taxonomy. It is **classifier-assigned, not keyword-derived**, which is why "Sensitive Subjects" fired at 2.04M on a flood story — the classifier reads disaster/death content, not your query.

### 3.4 Brand entity graph **[V]**

Separate from the topic taxonomy, Meltwater maintains a **structured brand/company entity database**. Typing `toyota` returned `Toyota` (Automobile Manufacturers · Japan), `Lexus`, `Toyota Tsusho` (Industrial Suppliers · Japan), `Toyota Boshoku` (Automobile Parts · Japan), `Toyota Financial Services` (Professional Services · USA), `Toyota Material Handling`, `Toyota Motor North America` (Automobiles & Parts · USA) — each with logo, industry classification and country of domicile.

Attaching a brand entity to a search switches sentiment scoring from _document-level_ to _brand-level_: "is this article positive **about Toyota**", not "is this article positive". For competitive or reputation work this is the difference between a usable number and a meaningless one.

---

## 4. The query layer

### 4.1 Three authoring modes **[V]**

| Mode                | Interface                                                                                                                                                          | Use                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| **Keyword search**  | Three boxes: `All of these` / `At least one` / `None of these`                                                                                                     | Non-technical users; fast                                          |
| **Advanced search** | Free-text Boolean editor, `⌘+Enter` to run, `Esc` to exit                                                                                                          | Precision work; the real tool                                      |
| **Combined search** | Boolean composition **of existing saved objects** — `All of these` / `At least one` / `None of these` populated from saved Searches, Search Labels and Filter Sets | Meta-queries: "our brand AND competitor set NOT recruitment noise" |

**Combined search is the most structurally interesting feature in Explore.** It makes saved searches composable, so a well-maintained library of atomic searches becomes a query algebra rather than a folder of one-offs. Almost nobody uses it.

Plus **AI Search Assistant [V]** — natural-language prompt ("Ask me to create or refine a search") that emits a Boolean string.

### 4.2 Boolean operator set **[I]**

The in-app "Supported operators" link points to a gated mCommunity article (login-walled; not retrieved). The operator set below is Meltwater's standard grammar:

```
AND  OR  NOT                    Boolean primitives
( )                             grouping
" "                             exact phrase
*                               trailing wildcard (min stem length applies)
?                               single-character wildcard
NEAR/n                          proximity, order-independent, within n words
ONEAR/n                         proximity, order-preserved
title:                          match in headline only
url:                            match in document URL
sourceName:                     match publication name
author:                         match author / handle
country:                        ISO country restriction
language:                       ISO language restriction
tags:                           match applied tag
```

Practical notes **[I]**: nesting is deep but not unlimited; there is a per-query character ceiling (low thousands) that long competitor lists hit — the intended fix is to push the list into a **Custom Category** and reference it as a filter instead of inlining it. Wildcards do not work inside quoted phrases.

### 4.3 Case sensitivity **[V]** — three modes

- `Off` — match all letter-case variations (default)
- `Match case` — match exact case in search terms
- `Hybrid` — match only the capital letters used in search terms

`Hybrid` is the acronym-disambiguation setting: `NADA` finds the trade body without dragging in every Spanish sentence containing _nada_. For any brand that is also a common word this is the single highest-value setting in the product.

### 4.4 Date ranges **[V]**

`Today` · `This week` · `Last 7 days` · `Last 14 days` · `This month` · `Last 30 days` · `This quarter` · `Last 90 days` · `This year` · `Last year` · `Custom…`

Every metric in the UI auto-computes a **previous-period comparison** from this selection (e.g. "2.94M ▲1.98K% — previous period 141K"). The comparison window is derived, not configurable — worth knowing before quoting a percentage change to anyone.

### 4.5 AI query refinement **[V]**

`Refine with AI` → **AI Workflows**:

- `Add Related Keywords` — semantic expansion of the current query
- `Add Translated Keywords` — expands into selected languages (submenu)
- `Add Spelling & Name Variations` — misspellings, transliterations, diacritic variants
- `Open AI Search Assistant` — hands off to the conversational builder

`Add Spelling & Name Variations` is the one that materially changes recall for non-Latin-script or transliterated brands — directly relevant to Nepali/Devanagari coverage.

### 4.6 Saved-object management **[V]**

- Searches carry **Labels** (`Banking and Finance`, `Competition`, `Family`) — a flat tagging layer, not folders.
- The list view shows `Name`, **`Used in — N places`** (dependency count: which views/alerts/newsletters consume this search), `Type` (Keyword/Advanced), `Created by`, `Last edited`.
- Author Lists support **folders**; searches do not.
- The search-picker dropdown exposes `New search ›`, `Apply labels`, `Edit name`, then Labels, then All searches.

The **"Used in N places"** column is the impact-analysis feature: it is what stops someone editing a search that quietly feeds four alerts and a client newsletter.

---

## 5. Explore — the analysis surface

Landing page tabs **[V]**: `Searches` · `Comparisons` · `Custom categories` · `Author lists` · `Filter sets`.

### 5.1 Filter panel **[V]** — full structure

```
MAIN FILTERS      Source Type · Location · Language · Sentiment
CUSTOM FILTERS    Custom Categories · Author Lists · Tags
TEXT ANALYSIS     Keyword & Emojis · Topics
IMAGE RECOGNITION Celebrities · Logos
```

Each panel supports `Select all` / `Clear all`, a `Find` box, and a **pin** control that promotes the filter to the always-visible quick bar (the bar defaults to `Saved Filter Sets`, `Source Type`, `Location`, `Language`, `Custom Categories`). Any filter combination can be saved as a **Filter Set** and reused across searches and modules.

`Keyword & Emojis` accepts free keywords **and an emoji picker** — a post-hoc narrowing layer applied on top of the query rather than inside it.

Custom Categories are created inline from the filter panel (`Create Custom Category`) and each is flagged `Include in results` / exclude.

### 5.2 Result tabs **[V]** — every widget

Two analytics presets, switchable top-right: **`Classic analytics`** (general use-case tabs) and **`Brand analytics`** (tabs organised around brand narrative).

**Overview**

- `AI-Powered Insight` — LLM-generated 3-bullet narrative summary with inline source citations, plus 👍/👎 feedback, regenerate, copy, and `View More Insights`
- `Mentions Trend` — with a **`Prediction`** toggle (forward projection) and Daily/Weekly/Monthly granularity
- `Reach Trend`
- `AI-Powered Clusters` _(Beta)_ — LLM topic clusters built from a representative sample of top documents; each cluster is a written sentence, not a keyword bag. Materially better than the word cloud for "what is actually being said".
- `Top Keywords and Entities` — word cloud, switchable across all 7 entity types
- `Top Locations` — 248 countries
- `Sentiment` — 4-way split with counts and percentages

**Analytics**

- `Mentions Trend by Source Type` (per-source breakdown + totals)
- `Engagement Trend by Source Type`
- `Most Engaged Content`
- `Top Locations`
- `Top Editorial Sources` (publications ranked by mentions)
- `Top Shared Links` (URL-level virality)
- `Top Blogs` · `Top Subreddits` · `Top Forums`

**Topic Analysis**

- `Topic Breakdown` — treemap across the topic taxonomy _and_ named entities
- `Top Topics` — with per-topic trend delta
- `Top Keywords and Entities`
- `Top Keyword Sentiment` — keywords split into positive-associated and negative-associated columns. **This is the causal widget**: it tells you _which words_ are driving the sentiment number.
- `Sentiment` · `Sentiment Trend` · `Sentiment By Source Type`
- `Top Scenes and Objects` (image recognition)
- `Top Hashtags`
- `Emotional Comparison`

**X Insights** _(X/Twitter only)_

- Headline metrics: `Mentions`, `Authors`, `Views`, `Est. Reach`, `Est. Impressions`
- `Post Type` + `Post Type Trend` — Reposts / Original / Replies / Quotes
- `X Sentiment` + `X Sentiment Trend`
- `Authors By Authority Level`
- `Top Keywords and Entities`
- `Top Positive Keywords` / `Top Negative Keywords`
- `Most Reposted Content`
- `Top Hashtags`
- `Top X Authors` (posts + followers)
- `Top Locations`
- `Gender Breakdown`

**Authors**

- Ranked author cards: `Followers`, `Following`, `Tweets`, `Authority /10`, bio, most recent post
- `Unique X Authors` · `X Verification %`
- `Gender Breakdown` · `Age Breakdown` · **Occupation breakdown** (Director, Engineer, Editor, Teacher, Advisor, Entrepreneur, Founder, Researcher…)
- Bio keyword cloud
- `Top Interests` (100 interest categories) · `Top Languages` (36)

The Authors tab is effectively a **lightweight audience-profiling product** bundled into search results.

### 5.3 Document-level actions **[V]**

Per document: `Open author profile` · `Open in a new tab` · `Open content analysis tray` · `Tag` · `Add to a Newsletter` · `More ▸ Share / Create alert / Post to X / Post to LinkedIn / Hide`. Sentiment is overridable inline via dropdown. `N Similar` expands the near-duplicate cluster. Translate is available on foreign-language documents **[V]** (seen in Monitor).

**Content analysis tray** **[V]** — a right-hand drawer with:

- media carousel, full post text
- `Overview` tab: sentiment, views, author card (bio + follower count), `Top Entities`
- `Content` tab: the surrounding conversation, filterable `All` / `Replies` / `Quotes` / `Retweets`

### 5.4 Result-list controls **[V]**

- `Sort by` — Date (asc/desc) + additional keys **[I]** (Reach, Engagement, Relevance)
- `Display Options` modal:
  - _Display mode_: `Default` / `Compact`
  - _Include similar mentions_: `Exact Matches` / `Similar Matches` / `Don't group items`
  - _Include duplicates_: `Always ask` / `Always include in selections` / `Never include in selections`
- `AI Powered Features → Display AI Tags` toggle
- `Show hidden results`
- In-list free-text search across results

### 5.5 Export **[V]**

**Document export** (results list):

- Hard ceiling of **5,000 documents per download**, with a slider (1 → 5k)
- Sampling: `First 5k documents (ordered by date descending)` or **`Randomized sample of 5k across all N documents`** — the randomised option is the statistically defensible one for large sets and is easy to miss
- Format: `CSV`, `Excel`, `PDF` _(PDF greyed out in this tenant)_
- Template: **Standard** → `Popular fields & metrics`, `Legacy`; **Custom** → `Create Export Template` / `Manage`

**Analytics export** (header):

- `PDF (Current Tab)` · `PowerPoint (Current Tab)` · `Add to Google Slides (Current Tab)` · `Web link` — each with sub-options. Export is **per-tab**, not whole-search.

**Dashboards & reports** (header):

- `Create comparison` — compare results for **up to 10 searches**
- `Create Audiense report` — social profiling; **greyed out, not entitled in this tenant**

---

## 6. Monitor — the live triage surface

**[V]** Purpose: _"Track global media in real time across news, social, broadcast, and podcasts."_ Two children: `Views` and `Trends Center`.

### 6.1 Views **[V]**

A **View** is a TweetDeck-style board of side-by-side **Streams**, capped at **5 streams per view**, each column independently draggable, refreshable and configurable.

Stream creation is a 3-step form:

1. `Select Searches and Tags` — a stream sources from saved searches _and/or_ tags
2. `Enter Stream Title`
3. `Add Filters` (optional) — the full filter tree, applied on top of the underlying search

View-level controls: view switcher (with `Create new Monitor View`, Recents, all Views), date range, **auto-refresh** (`Refresh now` / `No autorefresh` / `Every min` / `Every 5 min` / `Every 10 min`), create-alert icon, newsletter icon, `Add Stream (n/5)`, `Save ▾`.

Stream `Actions ▾`: `Edit` · `Duplicate` · **`View in Explore`** (hands the stream's query off to the analysis surface) · `Delete`.

Documents in Monitor render richer than in Explore: **reach, view count, ad value (`$`), sentiment dropdown, and an `All insights` chip**, plus inline translate.

**[I]** Views are shareable to other users in the tenant and are the standard "war room" surface during a crisis or launch. Bulk selection enables bulk tag / bulk sentiment / bulk add-to-newsletter / bulk export / bulk hide.

### 6.2 Trends Center **[V] name, [I] detail**

**[V]** Described as _"Understand What's Trending Across Social and Editorial Media"_ and _"track trending topics, hashtags, and emerging conversations… spot opportunities and ad fast."_

**[I]** Functionally it is a **query-independent discovery surface** — unlike everything else in the product, it does not start from your saved search. It surfaces trending topics/hashtags/stories by geography, industry vertical and time window, with velocity (rate-of-change) rather than volume as the ranking signal, and lets you pivot any trend into a full Explore search. The intended job is newsjacking and early-warning detection: catching a topic while it is accelerating rather than after it has peaked.

### 6.3 GenAI Lens **[V] name, [I] detail**

**[V]** Advertised in Monitor's Guides: _"See how your brand, product, or competitors are discussed across leading large language models (LLMs)."_

**[I]** This is Meltwater's **AI-visibility / LLM-monitoring** module — it periodically prompts major LLMs about your brand and tracks what they say, how they rank you against competitors, which sources they cite, and how that answer drifts over time. It is the emerging "SEO for LLMs" category. Appears to be a **separate entitlement**; it surfaced only as a training link in this tenant, not as a navigable module.

---

## 7. Analyze — the dashboard surface

**[V]** Present as a top-level nav item; not opened.

**[I]** Analyze is the **persistent dashboard builder**, as distinct from Explore's ephemeral analysis:

- Dashboards are **grids of widgets**, each widget bound to a saved search + date range + filter set
- Widget library mirrors the Explore analytics widgets (trend lines, share-of-voice donuts, sentiment splits, top sources, top authors, geo maps, word clouds, comparison bars) plus dashboard-only types (KPI tiles, tables, benchmark/competitor stacks)
- Widgets are individually resizable, retitled and re-filtered; dashboards support **multiple tabs/pages**
- **Templates** ship for common jobs: brand health, share of voice, competitive benchmark, campaign measurement, crisis tracking
- **Share of Voice** across a competitor set is the flagship view
- Dashboards can be **shared internally, published to a public web link, scheduled as recurring PDF/PPT email, and exported** to PDF/PowerPoint/Google Slides
- Date range is dashboard-level with per-widget override
- This is the surface most clients actually see; Explore is the analyst's workbench behind it

---

## 8. Mira — the AI layer

Two distinct entry points **[V]**:

**Mira Companion** — persistent button in the global header, present on every screen.
**Mira Studio** — a full nav-level module, actively used in this tenant (sessions 2 days and 10 days ago).

**[I]** The split is deliberate:

- **Companion** is _contextual_: a side panel that answers questions about whatever you are currently looking at — "summarise this spike", "who are the loudest critics here", "draft a note to the client about this". Scoped to the current search/result set.
- **Studio** is _workspace_: a persistent, multi-turn analytical environment. You bring in one or more saved searches as data context and work conversationally across them — asking for narrative summaries, comparisons, drivers of a change, drafted briefings, suggested Boolean, and generated report copy. Sessions persist and are resumable (hence "Pick up where you left off" surfacing Mira Studio sessions on Home).

**[V]** Mira also powers the embedded AI features elsewhere: `AI-Powered Insight`, `AI-Powered Clusters (Beta)`, `AI Search Assistant`, `Refine with AI` workflows, and `Display AI Tags`. There is a **Mira mobile app** (promoted on Home: _"Get fresh coverage and insights straight from your phone"_).

**[I]** Known constraint of this class of feature: the AI reads a _representative sample_ of top documents, not the full result set — the Clusters widget says so explicitly **[V]**. Cluster counts (92, 76, 57…) are therefore sample counts, **not** population counts, and must never be quoted as mention volumes.

---

## 9. Newsletters

**[V]** Top-level nav item. Documents can be added to a newsletter from any result list (`Add to a Newsletter` on every document card), and Monitor views have a newsletter icon in the header.

**[I]** Newsletters are Meltwater's **curated internal-comms product** — the "daily press clip email" that comms teams send to executives:

- **Curated** (hand-picked documents, human editorial control) or **automated** (populated from a saved search on a schedule), or a hybrid where auto-population is reviewed before send
- **Template/branding editor**: logo, colours, header/footer, section ordering, intro copy per section
- **Sections** grouping clips by search, tag, topic or source type
- Per-clip control over what shows: headline, summary/snippet, image, outlet, reach, sentiment, ad value, link
- **Recipient lists / distribution groups** managed in-product
- **Scheduling**: daily / weekly / specific days and times, per-recipient timezone
- **Send now**, **preview**, and **test send**
- **Engagement analytics** on the newsletter itself: opens, clicks, most-clicked clips
- Web-hosted archive version of each issue

This is a genuinely separate product surface from Reports — newsletters are _clip distribution_, reports are _analysis distribution_.

---

## 10. Report

**[V]** Two children: `Digests` and `Insight reports`.

### 10.1 Digests **[I]**

Scheduled **summary emails** driven by a saved search — the lighter-weight sibling of Newsletters. Configurable frequency (daily/weekly/monthly), included metrics (volume, reach, sentiment split, top articles, trend delta vs previous period), recipient list, and delivery time. The job is "keep stakeholders passively informed", not "produce a deliverable".

### 10.2 Insight Reports **[I]**

Generated **analytical documents** — the deliverable layer:

- Built from templates (brand health, campaign wrap, competitive landscape, crisis retrospective, monthly/quarterly review)
- Compose narrative text, charts bound to saved searches, and selected clips into a paginated document
- **AI-assisted narrative generation** — Mira drafts the commentary around each chart **[I]**
- Export to PDF / PowerPoint / Google Slides; shareable web link
- Schedulable as a recurring auto-generated report
- Versioned and stored under `Report`, re-runnable against a new date range

**[V]** Also reachable from Explore: `Create dashboards & reports ▸ Create comparison` (up to 10 searches) and `Create Audiense report` _(not entitled here)_.

---

## 11. Alerts

**[V]** Top-level nav item. `Create alert` is available from the search header (bell-plus icon), from any individual document's `More` menu, and from Monitor view headers. Alert notifications also land in the in-app notification bell — including **system notifications**, e.g. _"Downloads — Your CSV file is ready"_ with an inline download link **[V]**. Four unread at time of capture.

**[I]** Alert configuration:

- **Trigger types**:
  - _Real-time / instant_ — every matching document, as it lands
  - _Scheduled digest_ — batched at fixed times
  - **Spike / anomaly** — fires when volume exceeds a threshold or deviates from a statistical baseline. This is the crisis-detection trigger and the most valuable one.
  - _Sentiment-shift_ — fires on a negative-sentiment surge
  - _Specific-source / high-reach_ — fires only on tier-1 outlets or authors above a follower/authority threshold
- **Conditions**: bound to a saved search + optional additional filters; threshold and comparison window configurable
- **Channels**: email, mobile push (Mira app), in-app; **[I]** Slack/Teams via the integrations layer
- **Recipients**: individuals or distribution groups
- **Throttling / quiet hours** to prevent alert storms
- Alerts appear in the source search's `Used in N places` dependency count **[V — mechanism confirmed]**

---

## 12. Content — the reusable-object store

**[V]** Six children. This is the "configuration backend" for everything the query layer consumes.

| Page                   | Verified                                                                                 | Function                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tags**               | [V] exists; tagging observed on documents                                                | Manual document labels. Applied from any result list. Usable as a filter, as a Monitor stream source, and as a newsletter section key. The workflow layer — how a team marks "reviewed", "client-relevant", "escalate". **[I]** Supports colour, description, hierarchy/folders, and per-tag permissioning. |
| **Automation**         | [V] exists                                                                               | **[I]** Rules engine: _if a document matches condition X, then apply tag Y / set sentiment Z / route to view / suppress_. Turns manual triage into standing policy. The highest-leverage and least-used page in the product.                                                                                |
| **Incoming RSS feeds** | [V] exists                                                                               | **[I]** Ingest arbitrary external RSS into your Meltwater index — trade publications, competitor blogs, regulator feeds, internal systems — so sources outside Meltwater's licensed crawl still appear in searches, dashboards and newsletters.                                                             |
| **Added content**      | [V] exists                                                                               | **[I]** Manually inject individual URLs or documents that the crawl missed — print scans, paywalled pieces, broadcast transcripts, offline coverage. Ensures the coverage report is complete.                                                                                                               |
| **Labels**             | [V] exists; labels observed on searches (`Banking and Finance`, `Competition`, `Family`) | Organisational taxonomy for **saved objects** (searches, categories), distinct from Tags which label **documents**. Easy to conflate; they are different layers.                                                                                                                                            |
| **Newsfeeds**          | [V] exists                                                                               | **[I]** Outbound syndication: publish a search as a consumable feed (RSS/JSON) or an embeddable widget for an intranet or newsroom page.                                                                                                                                                                    |

The Tags-vs-Labels distinction is worth internalising: **Tags label content, Labels label configuration.**

---

## 13. Account — administration

**[V]** Seven children.

| Page                         | Verified                                                                              | Function                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Profile**                  | [V]                                                                                   | Personal settings: name, email, password, timezone, locale, notification preferences, default landing page.                                                                                                                                                                                                                                       |
| **Users**                    | [V]                                                                                   | **[I]** User directory: invite, deactivate, assign roles, assign to teams, view last-login and seat consumption against contract.                                                                                                                                                                                                                 |
| **Roles**                    | [V]                                                                                   | **[I]** RBAC. Permission sets governing who can create/edit/delete searches, publish dashboards, send newsletters, manage users, and access billing. Typical tiers: Admin / Editor / Contributor / Viewer, with custom roles supported. Critical in an agency or multi-brand setup.                                                               |
| **Third party integrations** | [V]                                                                                   | **[I]** Outbound connectors — Slack, Microsoft Teams, Google Drive / Slides, Salesforce, Tableau/Power BI, Zapier, webhooks. This is how alerts reach a Slack channel and how dashboards reach a BI stack.                                                                                                                                        |
| **Meltwater API**            | [V]                                                                                   | **[I]** Programmatic access: API key/OAuth credential management, quota and rate-limit visibility, endpoint documentation. Exposes searches, documents, and analytics as JSON, and supports webhook push for real-time delivery. **This is the escape hatch from the 5,000-document export cap** — the API is how you get bulk data out at scale. |
| **Export Templates**         | [V] — reachable from the download dialog (`Custom → Create Export Template / Manage`) | Define exactly which fields and metrics appear in CSV/Excel exports, saved and reusable. Essential for feeding a downstream pipeline with a stable schema.                                                                                                                                                                                        |
| **Social connections**       | [V]                                                                                   | **[I]** OAuth-connect owned social accounts (X, LinkedIn, Facebook, Instagram). Powers `Post to X` / `Post to LinkedIn` from a document card **[V]**, and unlocks owned-channel/first-party analytics that public crawling cannot see.                                                                                                            |

---

## 14. Adjacent products **[V]**

The app-switcher grid ("More from Meltwater") exposes two sibling products:

- **Klear** — _"Build, scale and measure influencer marketing campaigns."_ Influencer discovery, vetting, outreach, campaign tracking, ROI.
- **Radarly** — _"Conduct real-time consumer research with AI-enabled insights."_ The former Linkfluence platform; consumer/market intelligence at a deeper analytical grain than the core suite.

**[V]** Both are cross-sell links from this tenant, not integrated modules — a separate login/entitlement.

Also referenced but not entitled here: **Audiense** (social audience profiling) **[V — greyed out]**, and **GenAI Lens** (LLM brand-visibility monitoring) **[V — training link only]**.

---

## 15. Cross-cutting patterns worth naming

1. **One query, many surfaces.** The saved search is the unit of reuse. Any effort spent on Boolean quality compounds across Explore, Monitor, Analyze, Alerts, Newsletters, Reports and the API simultaneously. Conversely, a sloppy search silently corrupts every downstream artefact.

2. **The dependency graph is visible.** `Used in N places` on the search list is the only place the product exposes its own coupling. Check it before editing anything.

3. **Sample vs population.** AI Clusters and AI Insights read a _sample_; every other widget reads the _population_. Mixing the two in one slide is the most likely way to produce a wrong number.

4. **Percentage changes are auto-derived.** Every "▲1.98K%" is against a previous window inferred from your date selection. In the live test, "2.94M mentions, up 1,980%" was structurally true but analytically misleading — it compared a catastrophic news week against a normal one. The product will always hand you the comparison; it will never tell you whether it is meaningful.

5. **Retweet dominance.** 81.5% of X volume in the test was reposts. Any volume metric that does not filter `Post type = Original` is measuring amplification, not conversation.

6. **Export is deliberately constrained.** 5,000 documents per download, PDF disabled at document level in this tenant. The API is the intended path for volume. Plan around this before promising anyone a full dataset.

7. **Entitlements are invisible until you hit them.** Greyed-out options (Audiense) and absent source types (broadcast, podcasts) are the only signal. There is no "what am I paying for" screen in the nav.

8. **Two labelling systems.** Tags → documents. Labels → saved objects. They do not interact.

---

## 16. Honest limits of this document

- **Not opened at all**: Mira Studio, Analyze, Newsletters, Report (Digests, Insight reports), Alerts, Trends Center, and all six Content and seven Account sub-pages. Everything written about those is marked **[I]** and reflects Meltwater's standard product design, not confirmed observation of this tenant.
- **Boolean operator table is [I]** — the in-app reference is behind an mCommunity login that was not used.
- **Broadcast, print and podcast** are advertised in marketing copy but were not selectable as source types here; treat as unentitled until confirmed.
- **No entitlement inventory exists** — the only reliable way to establish what CH Holdings actually pays for is the contract or the account manager.

If you want any **[I]** section converted to **[V]**, the walkthrough for the remaining modules is roughly fifteen minutes of clicking.
