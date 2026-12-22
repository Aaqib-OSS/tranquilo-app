# Graph Report - tranquilo-app  (2026-12-22)

## Corpus Check
- 704 files · ~1,548,669 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 7, .toml 2, .example 1)

## Summary
- 4193 nodes · 9149 edges · 202 communities (183 shown, 19 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 307 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `17e77a0d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- SearchControllerHost
- Item
- items-rate-limit.ts
- TranquiloShelvesMode.ts
- Item
- on
- .start
- ref_node_path
- TranquiloStorylineMode
- db-backup.ts
- TranquiloTopbar
- scripts
- @playwright/test
- print-quote-api.ts
- og/[slug].ts
- env
- wikidata-client.ts
- harness.mts
- auth.ts
- img-warm.ts
- items-listing.test.ts
- ref_node_url
- CollectionStore
- img-origin-fetch.ts
- [tier].ts
- ref_node_fs
- logic.ts
- stubBackend
- lib/patreon.ts
- i18n/index.ts
- TranquiloSearchBar
- ITEMS
- items.ts
- biome.json
- with
- vocabulary-labels.ts
- package.json
- translation-coverage-report.ts
- on
- TranquiloShelfMode
- createSlideBuilder
- boards-api.ts
- img-s3.ts
- repair_artist_misattributions.mts
- t
- escapeHtml
- reportError
- community-partial.mts
- app.ts
- verify_feed_fixtures.mts
- translations.ts
- posthog.ts
- TranquiloLightbox
- source-identity.ts
- check_vibe_tag_batch.mts
- lib/storylines.ts
- img-fetch-guard.ts
- analyze
- cloudgear.mts
- ItemsApiClient
- FilterState
- TranquiloSupportStrip.ts
- scrollToSlide
- TranquiloTopbar.ts
- master-dims.ts
- sitemap.ts
- app.ts
- createRecycleWindow
- ItemsApiClient.ts
- boards-api.test.ts
- router.ts
- steps
- items-sql.ts
- lib/shelves.ts
- storyline-share.spec.mts
- v/[slug].ts
- vite.config.mts
- submit-collection.ts
- TranquiloFeed
- steps
- backfill_artist_raw.mts
- vercel-deployment-cleanup.ts
- tea-voice-check.ts
- profile_item_fill_rates.mts
- og-slug-image-fetch-headers.test.ts
- sourceLinks.ts
- img-store.ts
- i18n-completeness.test.ts
- build_artist_canonical_map.mts
- api-keys.ts
- subscribe.ts
- artist-canonical.ts
- generate-config.mts
- base-template.mts
- items-caller-errors.test.ts
- ArtworkViewTracker
- items-abuse-alert.ts
- ShareService
- compilerOptions
- captured-facts.ts
- client-ip.ts
- generate-changelog.mts
- img-object-key.ts
- merge_artist_names.mts
- setOfWorks.ts
- bump-version.mts
- action.yml
- OverlayHistoryManager
- filterUrl.ts
- img-admission.ts
- img-visitor-rate-limit.ts
- ulan-extract.ts
- translation-coverage-api.test.ts
- artist-profiles.ts
- test-e2e-required
- translation-coverage.ts
- select_e2e_specs.mts
- errorState.ts
- ScrollTelemetry
- share-links.test.ts
- term-translations-api.test.ts
- README.md
- generate-coverage-badge.mts
- body
- body
- caption-basic.ts
- Technical Standards & Architecture Reference
- errorArt.ts
- handler
- safeHttpUrl
- citation.ts
- Contributor Covenant Code of Conduct
- with
- most-viewed.ts
- Tranquilo
- callApi
- ScrollDepthTracker
- print-link.spec.mts
- auth-api.test.ts
- translation_coverage.mts
- Coding Conventions
- test.yml
- blob-ops.ts
- signup-alerts.test.ts
- migrate_blob_to_s3.mts
- source-health.ts
- dependencies
- lint-baseline.mts
- TranquiloUpsellToast
- introSlides.ts
- support-strip.spec.mts
- search-locale-api.test.ts
- vercel.json
- migrate_images_to_s3.mts
- updates
- gelato-quote.ts
- CatalogueCache
- institution-names.ts
- img-origin-failures.test.ts
- generate-humans-txt.mts
- TranquiloAccountModal.ts
- backup-restore-fidelity.test.ts
- caption-basic-api.test.ts
- wireArtworkImageState
- Contributing to Tranquilo
- `wikidata-artists.json`
- live-sources.test.ts
- items-detail-shape.test.ts
- no-analytics.spec.mts
- repair_met_artist_prefixes.mts
- ISlideBuilderHost
- translations-api.test.ts
- robots.test.ts
- extract_ulan_artists.mts
- Security Policy
- img-cache-alerts.ts
- accounts.spec.mts
- items-updated-at.test.ts
- shelf-share-page.test.ts
- category-share-page.test.ts
- patreon-webhook.test.ts
- issue-api-key.mts
- set-of-works-chip.test.ts
- write-endpoints-guard.test.ts
- contact_links
- env
- img-blob-head-degrades.test.ts
- category-pages.ts
- shelf-share.spec.mts
- items-manifest-columns.test.ts
- fakeRes
- restore-drill-reminder.test.ts
- image-failure.spec.mts
- PULL_REQUEST_TEMPLATE.md
- StorylineTier
- Changelog
- fakeRes
- Sql
- cron-dispatcher.test.ts
- redirect.js
- vite-env.d.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 208 edges
2. `Item` - 125 edges
3. `t()` - 99 edges
4. `@playwright/test` - 71 edges
5. `makeSql()` - 49 edges
6. `reportError()` - 47 edges
7. `scripts` - 47 edges
8. `gotoFeed()` - 46 edges
9. `@vercel/node` - 43 edges
10. `handler()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `Candidate strings outside the main dictionary` --references--> `t()`  [INFERRED]
  docs/user-facing-ui-string-inventory.md → src/i18n/index.ts
- `1. Search panel and search results` --references--> `TranquiloSearchBar`  [INFERRED]
  docs/user-facing-ui-string-inventory.md → src/components/TranquiloSearchBar.ts
- `signedInCookie()` --calls--> `startSession()`  [EXTRACTED]
  tests/boards-api.test.ts → lib/auth.ts
- `translation()` --calls--> `sourceHash()`  [EXTRACTED]
  tests/translations-api.test.ts → lib/translations.ts
- `checkInvariants()` --calls--> `isNamedMaker()`  [EXTRACTED]
  scripts/verify_feed_fixtures.mts → src/logic/logic.ts

## Import Cycles
- None detected.

## Communities (202 total, 19 thin omitted)

### Community 0 - "SearchControllerHost"
Cohesion: 0.06
Nodes (18): 10. Exclusions and follow-up checklist, 1. Search panel and search results, 2. Artwork feed, slide actions and image states, 3. Detail modal, citation, reporting, “The Twist” and “Meet the Cast”, 4. Discover, shelves, Storyline and set-of-works modes, 5. Top bar, collection export, lightbox, toast and support, 6. Loading/error and recovery states, 7. Newsletter and static-page forms (+10 more)

### Community 1 - "Item"
Cohesion: 0.09
Nodes (5): TranquiloDetailModal, ItemDetail, ITranquiloDetailModalHost, PrintQuoteResult, SetOfWorkIndexEntry

### Community 2 - "items-rate-limit.ts"
Cohesion: 0.09
Nodes (28): flagHeavyReader(), heavyReaderMessage(), refusedVisitorMessage(), repeatedlyRefusedMessage(), sendOpsEmail(), servedToVisitor(), acquireBudget(), acquireItemsBudget() (+20 more)

### Community 3 - "TranquiloShelvesMode.ts"
Cohesion: 0.07
Nodes (30): PointerPoint, VelocitySample, isShareableShelf(), shelfMarkup(), UNSHAREABLE_SHELF_IDS, escapeHtml(), shelvesMarkup(), TranquiloShelvesMode (+22 more)

### Community 4 - "Item"
Cohesion: 0.04
Nodes (11): DetailShelfContext, StorylineHandoffOpenDetail, CuratedLookupHost, IdsResponse, Pager, Item, ITranquiloFeedHost, ITranquiloLightboxHost (+3 more)

### Community 5 - "on"
Cohesion: 0.08
Nodes (35): closeDialog(), dialogHtml(), ensureDialog(), openDialog(), wireForm(), emailInput, errorMsg, form (+27 more)

### Community 6 - ".start"
Cohesion: 0.05
Nodes (21): TranquiloApp, adjustFeedScrollForHeightChange(), applyPaletteFilter(), closeOverlaySync(), closeSearch(), collectionCount(), escapeHtml(), fetchSetOfWorkDetail() (+13 more)

### Community 7 - "ref_node_path"
Cohesion: 0.04
Nodes (23): @electric-sql/pglite@^0.5.8, @electric-sql/pglite, migration, Sql, ddl(), makeSql(), run(), sql() (+15 more)

### Community 8 - "TranquiloStorylineMode"
Cohesion: 0.09
Nodes (8): StorylineRow, OpenDetailEventDetail, storylineMarkup(), TranquiloStorylineMode, STORYLINES, ITranquiloStorylineModeHost, Storyline, StorylineChapter

### Community 9 - "db-backup.ts"
Cohesion: 0.07
Nodes (38): applyMicrosecondColumns(), backupFilename(), backupSelectSql(), decodeBackupBody(), encodeBackupBody(), isDatedBackupName(), MICROSECOND_COLUMNS, alertOnFailure() (+30 more)

### Community 10 - "TranquiloTopbar"
Cohesion: 0.08
Nodes (5): wireCastSection(), TranquiloTopbar, addOption(), ITopbarHost, on()

### Community 11 - "scripts"
Cohesion: 0.04
Nodes (47): scripts, build, changelog, cloudgear, cloudgear:apply, cloudgear:env, cloudgear:generate, cloudgear:import (+39 more)

### Community 12 - "@playwright/test"
Cohesion: 0.06
Nodes (14): @playwright/test, LINKS, LOCS, BOOT_SHAPES, FIELDS, FIXTURE_CATEGORIES, openDiscover(), TrackEvent (+6 more)

### Community 13 - "print-quote-api.ts"
Cohesion: 0.09
Nodes (27): PrintQuote, quoteRateLimitOrRespond(), CARD_FEES, cents(), MARGIN, Markup, markupForRegion(), priceQuote() (+19 more)

### Community 14 - "og/[slug].ts"
Cohesion: 0.11
Nodes (31): buildCard(), buildCategoryCard(), buildDiscoverCard(), buildFallbackCard(), buildShareCard(), buildShelfCard(), buildStorylineCard(), CARD_IMAGE_BOX (+23 more)

### Community 15 - "env"
Cohesion: 0.05
Nodes (40): concurrency, cancel-in-progress, group, DATABASE_URL, IMG_CDN_BASE_URL, S3_ACCESS_KEY_ID, S3_BUCKET, S3_REGION (+32 more)

### Community 16 - "wikidata-client.ts"
Cohesion: 0.06
Nodes (48): ART_OCCUPATIONS, ArtistCandidate, ArtistEntry, artistQuery(), lit(), ArtistRecord, ArtistStore, Breaker (+40 more)

### Community 17 - "harness.mts"
Cohesion: 0.07
Nodes (19): actAndSettle(), activeIndex(), __dirname, feedRenderCount(), gotoCategory(), gotoDiscover(), hydratedCount(), @playwright/test (+11 more)

### Community 18 - "auth.ts"
Cohesion: 0.15
Nodes (31): fail(), handler(), METHODS, authBudgetOrRespond(), authConfig(), authEnabled(), AuthResponse, canSignIn() (+23 more)

### Community 19 - "img-warm.ts"
Cohesion: 0.07
Nodes (31): OriginResolver, ImgS3Config, ALL_SOURCES, assertSourceAllowed(), bufferFrom(), ColdItemRow, coldItemsSql(), DEFAULT_INTERVAL_MS (+23 more)

### Community 20 - "items-listing.test.ts"
Cohesion: 0.09
Nodes (19): hashAccessToken(), issueAccessToken(), mintAccessToken(), fakeRes(), FILES, insertKey(), bearer, KEY (+11 more)

### Community 21 - "ref_node_url"
Cohesion: 0.06
Nodes (21): byKey, drafts, keys, ROOT, sql, CRON, crons, __dirname (+13 more)

### Community 22 - "CollectionStore"
Cohesion: 0.09
Nodes (14): AccountCollection, Board, boardsPost(), firstBoard(), importLocalSaves(), ItemRef, SaveRejection, signInSaves() (+6 more)

### Community 23 - "img-origin-fetch.ts"
Cohesion: 0.10
Nodes (29): addressRefused(), ALLOWED_ORIGIN_HOSTS, assertPublicResolution(), detectRasterContentType(), embeddedIPv4(), fetchFollowingRedirectsUnchecked(), fetchOriginOnce(), fetchStoredCopy() (+21 more)

### Community 24 - "[tier].ts"
Cohesion: 0.11
Nodes (28): alertedConditions, alertOnce(), bookShed(), canShedToOrigin(), DisplayBlob, firstValue(), handler(), redirectToOrigin() (+20 more)

### Community 25 - "ref_node_fs"
Cohesion: 0.05
Nodes (29): vitest, NilOr, findTicketRefs(), PREFIXES, TICKET_REF, calls, vercel, FILES (+21 more)

### Community 26 - "logic.ts"
Cohesion: 0.09
Nodes (31): clamp(), COLLECTIVE_ATTRIBUTION_RE, computeCentury(), contrastRatio(), declusterOrder(), violates(), deriveTint(), FEED_DEPTH_MILESTONES (+23 more)

### Community 27 - "stubBackend"
Cohesion: 0.07
Nodes (16): openTarget(), TARGET, BASE, openDetailFor(), gotoFeedWithPalette(), RED_ITEM, stubBackend(), BASE (+8 more)

### Community 28 - "lib/patreon.ts"
Cohesion: 0.07
Nodes (39): handler(), header(), readRawBody(), ALERT_WORTHY_TYPES, describeEvent(), handler(), readRawBody(), ResendEvent (+31 more)

### Community 29 - "i18n/index.ts"
Cohesion: 0.14
Nodes (22): baseLanguage(), canonical(), fallbackChain(), interpolate(), Lookupable, matchLocale(), pluralKey(), resolveLocale() (+14 more)

### Community 30 - "TranquiloSearchBar"
Cohesion: 0.12
Nodes (8): escapeHtml(), FacetEntry, fetchSearchJson(), searchBarMarkup(), SearchSuggestion, TranquiloSearchBar, InstitutionOption, shuffled()

### Community 31 - "ITEMS"
Cohesion: 0.09
Nodes (19): NO_TEA, openDetailFor(), TEA, NO_TEA, openDetailFor(), TEA, FixtureItem, WITH_CAPTION (+11 more)

### Community 32 - "items.ts"
Cohesion: 0.08
Nodes (33): buildQuery(), BuiltQuery, correctionQuery(), decodeListingCursor(), decodeShuffleCursor(), detailQuery(), encodeShuffleCursor(), FacetRow (+25 more)

### Community 33 - "biome.json"
Cohesion: 0.06
Nodes (31): source, assist, actions, enabled, files, ignoreUnknown, includes, formatter (+23 more)

### Community 34 - "with"
Cohesion: 0.08
Nodes (31): if, runs-on, steps, jobs, dependency-audit, secret-scan, secret-scan-history, name (+23 more)

### Community 35 - "vocabulary-labels.ts"
Cohesion: 0.11
Nodes (21): SERVED_ORIGINS, TERM_FIELDS, FACET_FOR, VocabularyEntry, VocabularyLabels, vocabularyLabels(), BrowseHint, lookup() (+13 more)

### Community 36 - "package.json"
Cohesion: 0.08
Nodes (29): description, devDependencies, @biomejs/biome@2.5.15, @playwright/test@^1.64.0, posthtml@^0.16.7, posthtml-extend@^0.6.5, prisma@7.10.0, @types/bun@^1.4.1 (+21 more)

### Community 37 - "translation-coverage-report.ts"
Cohesion: 0.20
Nodes (10): CoverageLine, coverageReport(), CoverageTranslation, EntityType, SourceField, Status, statusOf(), pickTranslation() (+2 more)

### Community 38 - "on"
Cohesion: 0.19
Nodes (17): itemPrintCountry(), wirePrint(), countryName(), fillQuote(), mockup(), money(), render(), currentLocale() (+9 more)

### Community 39 - "TranquiloShelfMode"
Cohesion: 0.33
Nodes (3): TranquiloShelfMode, step(), RuleShelf

### Community 40 - "createSlideBuilder"
Cohesion: 0.14
Nodes (23): sameCuratedItem(), collectRefreshers, createSlideBuilder(), applyNudityGate(), buildSlide(), buildSlideContents(), refreshCollectBtn(), createSlideShell() (+15 more)

### Community 41 - "boards-api.ts"
Cohesion: 0.15
Nodes (23): addItem(), AddResult, boardIdFrom(), handler(), importLimit(), METHODS, NEEDS_BOARD, reply() (+15 more)

### Community 42 - "img-s3.ts"
Cohesion: 0.19
Nodes (15): amzDateNow(), canonicalUriFor(), errorMessage(), getObject(), GetResult, hmac(), putObject(), S3Credentials (+7 more)

### Community 43 - "repair_artist_misattributions.mts"
Cohesion: 0.22
Nodes (8): AUDIT, AuditRow, COMMIT, ROOT, ROWS, RULES, sql, STAMP

### Community 44 - "t"
Cohesion: 0.17
Nodes (25): formatCitation(), publicationLabel(), buildCastSectionHtml(), buildPaletteDotsHtml(), buildTeaSourcesHtml(), buildTwistSectionHtml(), CITATION_STYLES, citeButtonHtml() (+17 more)

### Community 45 - "escapeHtml"
Cohesion: 0.14
Nodes (11): setOfWorksMarkup(), TranquiloSetOfWorksMode, curatedKey(), findCuratedItem(), renumberResolved(), resolveCuratedItems(), resolveCuratedList(), SetOfWork (+3 more)

### Community 46 - "reportError"
Cohesion: 0.17
Nodes (21): CronJob, handler(), REAL_JOBS, digest(), isCronAuthorized(), BlobTierTotals, checkBlobOperations(), handler() (+13 more)

### Community 47 - "community-partial.mts"
Cohesion: 0.10
Nodes (29): PatronGroup, PATREON_HOSTS, patreonLinkHtml(), patreonUrl(), TranquiloPatreonLink, escapeHtml(), bot, __dirname (+21 more)

### Community 48 - "app.ts"
Cohesion: 0.14
Nodes (12): TranquiloMusicToggle, CATEGORY_TO_MUSIC_BUCKET, MUSIC_BUCKETS, SHELVES, Category, MusicBucket, MusicBucketKey, __dirname (+4 more)

### Community 49 - "verify_feed_fixtures.mts"
Cohesion: 0.11
Nodes (21): apiFetch(), fetchAllItems(), fetchAllPages(), fetchManifest(), PageOptions, resolveApi(), API, checkInvariants() (+13 more)

### Community 50 - "translations.ts"
Cohesion: 0.13
Nodes (24): applyTerms(), applyTranslations(), AVAILABLE, contentLocaleChain(), EntityType, FieldTranslation, followSourceCase(), itemFields() (+16 more)

### Community 51 - "posthog.ts"
Cohesion: 0.11
Nodes (11): BeaconOptions, CloudflareAnalytics, initCloudflareAnalytics(), initPosthog(), PosthogHandle, posthogInstance, whenIdle(), Window (+3 more)

### Community 52 - "TranquiloLightbox"
Cohesion: 0.16
Nodes (5): lightboxMarkup(), TranquiloLightbox, step(), attempt(), endZoomPointer()

### Community 53 - "source-identity.ts"
Cohesion: 0.18
Nodes (7): checkRecentImageLoadFailures(), checkSourceReachability(), errorMessage(), recordProbeSuccess(), imageFetchHeaders(), clientReturning(), reachabilityClient()

### Community 54 - "check_vibe_tag_batch.mts"
Cohesion: 0.11
Nodes (23): ApplyPlan, checkCandidate(), findDuplicateIds(), Finding, planApply(), PlanRow, UNSERVEABLE_STATUSES, VibeTagCandidate (+15 more)

### Community 55 - "lib/storylines.ts"
Cohesion: 0.22
Nodes (6): appSource, __dirname, shareServiceSource, slugCodecSource, storylineModeSource, vercelConfig

### Community 56 - "img-fetch-guard.ts"
Cohesion: 0.15
Nodes (19): shedWrites(), acquireFetchToken(), acquireHostToken(), blockHost(), blockSource(), bumpShedReason(), bumpStat(), claimFetch() (+11 more)

### Community 57 - "analyze"
Cohesion: 0.08
Nodes (25): permissions, runs-on, steps, strategy, jobs, analyze, language, name (+17 more)

### Community 58 - "cloudgear.mts"
Cohesion: 0.16
Nodes (20): ALL_METHODS, API_ORIGIN_ID, attachApiOrigin(), attachedApiOrigin(), DOMAIN, envRef(), quote(), SITE_API_PATTERNS (+12 more)

### Community 60 - "FilterState"
Cohesion: 0.10
Nodes (4): FilterState, ActiveConcept, FilterUrlSource, stateWith()

### Community 61 - "TranquiloSupportStrip.ts"
Cohesion: 0.16
Nodes (21): allLinks(), brokenStripHtml(), closeDialog(), comingSoonStripHtml(), dialogHtml(), DONATE, DonateConfig, DonateTier (+13 more)

### Community 62 - "scrollToSlide"
Cohesion: 0.11
Nodes (13): _basicItem, openDetailWithCaption(), _teaItem, collectSlide(), scrollToSlide(), link(), openLightboxAt(), Window (+5 more)

### Community 63 - "TranquiloTopbar.ts"
Cohesion: 0.20
Nodes (12): accountToggleMarkup(), escapeHtml(), h(), languageToggleMarkup(), switchLanguage(), topbarMarkup(), ArtistProfile, adoptPageLocale() (+4 more)

### Community 64 - "master-dims.ts"
Cohesion: 0.12
Nodes (19): assertSourceMeasurable(), DAILY_LIMIT, ERROR_LIMIT, HEADER_BYTES, jpegDimensions(), MEASURABLE_SOURCES, measureBatch(), MIN_INTERVAL_MS (+11 more)

### Community 65 - "sitemap.ts"
Cohesion: 0.19
Nodes (16): handler(), STATIC_PAGES, getShelfPreview(), isShareableShelf(), escapeXml(), renderStaticPageHreflangLinks(), TranslatedPages, localeProjects (+8 more)

### Community 66 - "app.ts"
Cohesion: 0.09
Nodes (21): currentUser(), LinkOutcome, post(), requestSignInLink(), signOut(), takeSignInToken(), userEmail(), verifySignIn() (+13 more)

### Community 67 - "createRecycleWindow"
Cohesion: 0.18
Nodes (23): createRecycleWindow(), activeSlideIndex(), buildWindowContents(), dehydrateSlide(), ensureHydrated(), fetchHydrationBatch(), fillFirstScreen(), more() (+15 more)

### Community 68 - "ItemsApiClient.ts"
Cohesion: 0.08
Nodes (19): main(), BOOT_SHAPES, FacetsResponse, IdsLookup, assertOk(), RateLimitedError, Window, SearchFacets (+11 more)

### Community 69 - "boards-api.test.ts"
Cohesion: 0.18
Nodes (9): auth, boardsConfig, call(), db, FILES, myBoardId(), Reply, signedInCookie() (+1 more)

### Community 70 - "router.ts"
Cohesion: 0.10
Nodes (19): handler(), accountArea(), firstValue(), handler(), Matcher, matchers, pageSlug(), resolve() (+11 more)

### Community 71 - "steps"
Cohesion: 0.09
Nodes (22): runs-on, steps, default, description, options, type, bump_type, jobs (+14 more)

### Community 72 - "items-sql.ts"
Cohesion: 0.09
Nodes (22): Sql, getHeroPool(), HeroPoolEntry, rankCase(), refreshVocabSql(), refreshWordsSql(), SCALAR_FIELDS, sweepSql() (+14 more)

### Community 73 - "lib/shelves.ts"
Cohesion: 0.12
Nodes (13): getShelf(), getShelves(), parseJsonbField(), rowToShelf(), Shelf, ShelfItemRow, ShelfRow, shelfTitleSlug() (+5 more)

### Community 74 - "storyline-share.spec.mts"
Cohesion: 0.11
Nodes (13): fixtureStoryline(), gotoStoryline(), STORY, NO_SOURCE, WITH_SOURCE, STORY, FIRST, openAStoryline() (+5 more)

### Community 75 - "v/[slug].ts"
Cohesion: 0.09
Nodes (33): clampDescription(), decodeSlugId(), getAppHtml(), handler(), ItemRow, metaTags(), PageMeta, parseSlug() (+25 more)

### Community 76 - "vite.config.mts"
Cohesion: 0.10
Nodes (20): vite@^8.2.5, vite, bootDataUrls(), PROVISIONING_STRATEGIES, translatedPageInputs, baseTemplate(), addBootPreloads(), bootPreload() (+12 more)

### Community 77 - "submit-collection.ts"
Cohesion: 0.11
Nodes (22): COLLECTION_FIELD_MAX, FEEDBACK_MAX, FEEDBACK_REQUIRED_FIELDS, FEEDBACK_TYPES, FormBody, handleFeedback(), handler(), handleReport() (+14 more)

### Community 78 - "TranquiloFeed"
Cohesion: 0.18
Nodes (5): encodeSlugId(), heroRandom(), markFeedSeen(), shouldShowHeroes(), TranquiloFeed

### Community 79 - "steps"
Cohesion: 0.10
Nodes (20): runs-on, steps, REASON, reason, jobs, bump, name, on (+12 more)

### Community 80 - "backfill_artist_raw.mts"
Cohesion: 0.10
Nodes (16): rawArtistFor(), RawCandidateRow, audited, CANONICALISED_FROM, canonicals, COMMIT, everCanonical(), fill (+8 more)

### Community 81 - "vercel-deployment-cleanup.ts"
Cohesion: 0.14
Nodes (14): authHeaders(), DELETABLE_STATES, deleteDeployment(), FetchFn, FetchResponse, handler(), HandlerOptions, listAllDeployments() (+6 more)

### Community 82 - "tea-voice-check.ts"
Cohesion: 0.17
Nodes (19): checkClaims(), checkCrossReferences(), CheckedItem, checkItem(), checkLinks(), checkPublication(), checkReadability(), checkRefusingHosts() (+11 more)

### Community 83 - "profile_item_fill_rates.mts"
Cohesion: 0.16
Nodes (16): assertReadOnly(), COMPANION_QUERIES, FILL_EXCLUDED_COLUMNS, FILL_SQL, printReport(), profile(), Query, ROOT (+8 more)

### Community 84 - "og-slug-image-fetch-headers.test.ts"
Cohesion: 0.32
Nodes (5): MAX_ORIGIN_BYTES, imageResponse(), JPEG, stubFetch(), stubImageResponse()

### Community 85 - "sourceLinks.ts"
Cohesion: 0.19
Nodes (14): csvField(), ExportService, institutionName(), isAggregatorSource(), museumByHost(), smithsonianMuseum(), SOURCE_IS_AGGREGATOR, SOURCE_LINK_LABELS (+6 more)

### Community 86 - "img-store.ts"
Cohesion: 0.26
Nodes (10): CacheHit, CdnBase, cdnUrlFor(), configFromEnv(), ImgCacheEntry, recordObject(), recordObjectSql(), resolveHit() (+2 more)

### Community 87 - "i18n-completeness.test.ts"
Cohesion: 0.18
Nodes (16): PLACEHOLDER_PATTERN, DICTIONARIES, Dictionary, en, LocaleCode, ptBR, checkLocale(), describeGap() (+8 more)

### Community 88 - "build_artist_canonical_map.mts"
Cohesion: 0.11
Nodes (18): Aliases, CanonicalGroup, ALIASES, allHeld, ArtistInfo, { artists }, byId, counts (+10 more)

### Community 89 - "api-keys.ts"
Cohesion: 0.14
Nodes (14): authenticateKey(), bearerToken(), KEY_PREFIX, KeyAuth, keyBudgetOrRespond(), KeyLimits, KeyResponse, recordKeyUsage() (+6 more)

### Community 90 - "subscribe.ts"
Cohesion: 0.07
Nodes (32): createContact(), createStringProperty(), extractPropertyStringValue(), FIELD_MAX, getContact(), handler(), MergedContact, mergedContact() (+24 more)

### Community 91 - "artist-canonical.ts"
Cohesion: 0.23
Nodes (15): applyAliases(), bare(), buildCanonicalMap(), chooseCanonical(), diacritics(), excludedVariants(), flipSurnameFirst(), hyphens() (+7 more)

### Community 92 - "generate-config.mts"
Cohesion: 0.12
Nodes (17): parseToml(), parseValue(), stripComment(), TomlDocument, TomlTable, TomlValue, BOOT_URLS_OUTPUT_PATH, BROWSER_OUTPUT_PATH (+9 more)

### Community 93 - "base-template.mts"
Cohesion: 0.09
Nodes (30): localizedPagePath(), builtHtml(), __dirname, HANDLERS, ROOT, source(), built(), __dirname (+22 more)

### Community 94 - "items-caller-errors.test.ts"
Cohesion: 0.50
Nodes (4): db, get(), mockRes(), sentry

### Community 95 - "ArtworkViewTracker"
Cohesion: 0.18
Nodes (6): ARTWORK_VIEW_DWELL_MS, ArtworkViewHost, ArtworkViewTracker, ViewedItem, makeTracker(), Rec

### Community 96 - "items-abuse-alert.ts"
Cohesion: 0.09
Nodes (26): QuerySql, ALERT_EMAILS_PER_HOUR, FIREWALL_URL, HeavyReader, RefusableKind, RefusedVisitor, VISITOR_ACTIVE_HOURS_MIN, VISITOR_ACTIVE_MIN_ITEMS (+18 more)

### Community 97 - "ShareService"
Cohesion: 0.25
Nodes (3): ShareService, ShareServiceHost, makeService()

### Community 98 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+9 more)

### Community 99 - "captured-facts.ts"
Cohesion: 0.22
Nodes (13): serializeKeyedExtras(), asObject(), creator(), matching(), safeParse(), ServedExternalIds, servedExternalIds(), ServedSourceMeta (+5 more)

### Community 100 - "client-ip.ts"
Cohesion: 0.20
Nodes (13): clientIp(), digest(), forwardedHop(), fromOurCdn(), HeaderValue, headerValue(), hextets(), normalize() (+5 more)

### Community 101 - "generate-changelog.mts"
Cohesion: 0.18
Nodes (16): BumpType, CHANGELOG_PATH, collectEntries(), __dirname, Entry, git(), main(), parseArgs() (+8 more)

### Community 102 - "img-object-key.ts"
Cohesion: 0.22
Nodes (14): contentHash(), idSegment(), legacyBlobPathname(), objectKeyFor(), prefixFor(), shardFor(), TIERS, trimDashes() (+6 more)

### Community 103 - "merge_artist_names.mts"
Cohesion: 0.14
Nodes (15): SpellingCount, AUDIT, COMMIT, FROM_MAP, main(), MAP, PlanEntry, planFromCanonicalMap() (+7 more)

### Community 104 - "setOfWorks.ts"
Cohesion: 0.43
Nodes (5): getSetOfWork(), getSetOfWorksIndex(), parseItemsField(), rowToSetOfWork(), SetOfWorkRow

### Community 105 - "bump-version.mts"
Cohesion: 0.19
Nodes (15): bump(), BUMP_TYPES, BumpType, currentVersion(), __dirname, git(), inferBumpType(), lastVersionTag() (+7 more)

### Community 106 - "action.yml"
Cohesion: 0.14
Nodes (13): description, CLOUDGEAR_SHA, inputs, sha, name, runs, steps, using (+5 more)

### Community 107 - "OverlayHistoryManager"
Cohesion: 0.18
Nodes (4): OverlayHistoryHost, OverlayHistoryManager, fakeOverlayEl(), makeHost()

### Community 108 - "filterUrl.ts"
Cohesion: 0.22
Nodes (9): categoryPageSlug(), MAX_QUERY_CHARS, AllowedFilterValues, filterQueryString(), filterUrl(), ParsedFilters, parseFilterQuery(), allowed (+1 more)

### Community 109 - "img-admission.ts"
Cohesion: 0.23
Nodes (10): AdmissionVerdict, DEFAULT_THRESHOLDS, fastPathMinRequests(), fastPathWindowSeconds(), markStored(), noteRequest(), thresholdFor(), touch() (+2 more)

### Community 110 - "img-visitor-rate-limit.ts"
Cohesion: 0.12
Nodes (12): acquireVisitorToken(), rateLimitOrRespond(), RateLimitResponse, RequestWithHeaders, retryAfterSeconds(), VisitorVerdict, failsSafeWithoutSecret(), visitorKey() (+4 more)

### Community 111 - "ulan-extract.ts"
Cohesion: 0.27
Nodes (13): buildIndex(), groupBySubject(), lookup(), LookupResult, narrowByParenthetical(), normalise(), parseTermRow(), SubjectGroup (+5 more)

### Community 112 - "translation-coverage-api.test.ts"
Cohesion: 0.16
Nodes (12): ITEM_FIELDS, Coverage, coverage(), db, FacetsBody, get(), insert(), mockRes() (+4 more)

### Community 113 - "artist-profiles.ts"
Cohesion: 0.29
Nodes (8): resolveArtistProfileForBanner(), buildSearchIndex(), findArtistProfileForQuery(), getArtistProfile(), SearchIndexEntry, STORE, toProfile(), WikidataEntry

### Community 114 - "test-e2e-required"
Cohesion: 0.14
Nodes (14): jobs, test-e2e, test-e2e-required, test-js, shard, fail-fast, matrix, if (+6 more)

### Community 115 - "translation-coverage.ts"
Cohesion: 0.26
Nodes (12): coverageQuery(), coverageResult(), CoverageRow, itemLevelIds(), KEY(), liveValues(), loadCoverage(), nonEmpty() (+4 more)

### Community 116 - "select_e2e_specs.mts"
Cohesion: 0.20
Nodes (13): changedFiles(), __dirname, GROUPS, main(), PATH_RULES, PathRule, Plan, planFor() (+5 more)

### Community 117 - "errorState.ts"
Cohesion: 0.23
Nodes (10): IBRAM_TERMS_PAGES, ibramTermsPage(), LICENSE_LABELS, licenseLabel(), pickRandomErrorArt(), ErrorStateOptions, escapeHtml(), rateLimitedMessage() (+2 more)

### Community 118 - "ScrollTelemetry"
Cohesion: 0.29
Nodes (3): ScrollTelemetry, ScrollTelemetryHost, makeTelemetry()

### Community 119 - "share-links.test.ts"
Cohesion: 0.15
Nodes (10): appSource, __dirname, encodeSlugId(), feedSource, REAL_IDS, shareServiceSource, shareUrlFor(), slideBuilderSource (+2 more)

### Community 120 - "term-translations-api.test.ts"
Cohesion: 0.15
Nodes (8): ApiItem, db, get(), MockRes, mockRes(), SCHEMA, terms, TestSql

### Community 121 - "README.md"
Cohesion: 0.15
Nodes (8): 1. Quick Command Reference, 2. Non-Negotiable Hard Constraints, 3. Code Style & Conventions, 4. Git & Commit Hygiene, AGENTS.md — AI Assistant Guidelines, Naming convention, Reconstructing the order (why some of this is marked "best-effort"), sql/

### Community 122 - "generate-coverage-badge.mts"
Cohesion: 0.22
Nodes (7): badge, BADGE_PATH, __dirname, pct, ROOT, summary, SUMMARY_PATH

### Community 123 - "body"
Cohesion: 0.15
Nodes (12): description, label, placeholder, body, attributes, id, type, validations (+4 more)

### Community 124 - "body"
Cohesion: 0.15
Nodes (12): description, label, value, body, attributes, id, type, validations (+4 more)

### Community 125 - "caption-basic.ts"
Cohesion: 0.21
Nodes (11): buildCaptionBasic(), CAPTION_FIELDS, Captioned, Fields, localizeCaptionBasic(), text(), Words, wordsFor() (+3 more)

### Community 126 - "Technical Standards & Architecture Reference"
Cohesion: 0.15
Nodes (12): 1. Core Technology Stack, 2. Module System & Code Formatting, 3. Hard Operational Constraints, 4. Architecture & Data Placement, 5. Database Strategy & Migrations, 6. Testing, CI & Quality Assurance, 7. Workflow & Security Best Practices, Continuous Integration (GitHub Actions) (+4 more)

### Community 128 - "handler"
Cohesion: 0.14
Nodes (15): authorizationHeader(), encodeListingCursor(), handler(), keyedShapeName(), serializeManifestRow(), printRegionFromHeaders(), regionForCountry, createPrintRules() (+7 more)

### Community 129 - "safeHttpUrl"
Cohesion: 0.22
Nodes (11): castWithSafeLinks(), imgProxyUrl(), parseJsonbField(), serializeCuratedText(), serializeRow(), TeaVoicePublication, teaVoicePublication(), teaVoiceSources() (+3 more)

### Community 130 - "citation.ts"
Cohesion: 0.27
Nodes (12): abnt(), ABNT_MONTHS, apa(), CitableItem, CitationStyle, clean(), FORMATTERS, mla() (+4 more)

### Community 131 - "Contributor Covenant Code of Conduct"
Cohesion: 0.17
Nodes (12): 1. Correction, 2. Warning, 3. Temporary Ban, 4. Permanent Ban, Attribution, Contributor Covenant Code of Conduct, Enforcement, Enforcement Guidelines (+4 more)

### Community 132 - "with"
Cohesion: 0.23
Nodes (12): if, name, run, uses, with, steps, steps, bun-version (+4 more)

### Community 133 - "most-viewed.ts"
Cohesion: 0.12
Nodes (10): mostViewedArtworks(), MostViewedOptions, MostViewedRow, @neondatabase/serverless, COMMIT, thresholdArg, limit, sinceDays (+2 more)

### Community 134 - "Tranquilo"
Cohesion: 0.17
Nodes (12): Contributing, Contributors, Documentation, Getting started, Licensing, Project layout, Provisioning infrastructure, Status (+4 more)

### Community 135 - "callApi"
Cohesion: 0.08
Nodes (15): domain, region, zone, wireReportMenu(), Api, callApi(), startCloudgear(), warmApi() (+7 more)

### Community 136 - "ScrollDepthTracker"
Cohesion: 0.26
Nodes (3): ScrollDepthTracker, ScrollDepthTrackerHost, makeTracker()

### Community 137 - "print-link.spec.mts"
Cohesion: 0.33
Nodes (6): BASE, COUNTRY_OF_REGION, FixtureItem, openDetail(), quoteBody(), quoteRequests

### Community 138 - "auth-api.test.ts"
Cohesion: 0.21
Nodes (9): auth, call(), cookiePair(), db, FILES, linkToken(), Reply, signIn() (+1 more)

### Community 139 - "translation_coverage.mts"
Cohesion: 0.15
Nodes (11): columns, items, locales, report, rows, shelves, sources, sql (+3 more)

### Community 140 - "Coding Conventions"
Cohesion: 0.18
Nodes (10): Coding Conventions, Data Placement Architecture, Database Strategy (Raw SQL + Prisma Migrations), File Naming & Architecture Rules, Non-TypeScript Conventions, Testing Strategy, Tooling & Dependency Guarantees, TS Stack (Bun + Biome) (+2 more)

### Community 141 - "test.yml"
Cohesion: 0.18
Nodes (10): name, on, pull_request, push, workflow_dispatch, permissions, contents, pull-requests (+2 more)

### Community 142 - "blob-ops.ts"
Cohesion: 0.25
Nodes (6): BlobFn, BlobOpsDeps, makeCountedBlobOps(), count(), monthToDateOps(), harness()

### Community 143 - "signup-alerts.test.ts"
Cohesion: 0.20
Nodes (5): call(), FEEDBACK, mockRes(), reportProblem, SIGNUP

### Community 144 - "migrate_blob_to_s3.mts"
Cohesion: 0.26
Nodes (10): assertToken(), BlobManifestItem, commands, COMMIT, doDownload(), doList(), doUpload(), localPathFor() (+2 more)

### Community 145 - "source-health.ts"
Cohesion: 0.29
Nodes (6): checkSourceFetchHealth(), classifySources(), healthAlerts(), loadSourceHealth(), SourceHealthRow, SourceVerdict

### Community 146 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @neondatabase/serverless@^1.1.0, posthog-js@^1.438.6, @sentry/node@^11.6.0, svix@^2.5.0, @vercel/blob@^2.7.0, ws@^8.22.0, posthog-js (+2 more)

### Community 147 - "lint-baseline.mts"
Cohesion: 0.22
Nodes (6): AreaChange, AreaCounts, AREAS, compareToBaseline(), countWarningsByArea(), Diagnostic

### Community 149 - "introSlides.ts"
Cohesion: 0.10
Nodes (16): buildIntroSlideForFeed(), actionCard(), buildEmptyCollectionSlide(), buildIntroSlide(), h(), INSTITUTION_LABELS, institutionLabel(), institutionOptions() (+8 more)

### Community 150 - "support-strip.spec.mts"
Cohesion: 0.47
Nodes (4): dialog(), openChooser(), save(), strip()

### Community 151 - "search-locale-api.test.ts"
Cohesion: 0.22
Nodes (7): db, ids(), insert(), mockRes(), SCHEMA, Sql, term()

### Community 152 - "vercel.json"
Cohesion: 0.18
Nodes (10): includeFiles, buildCommand, crons, devCommand, functions, api/v/[slug].ts, headers, outputDirectory (+2 more)

### Community 153 - "migrate_images_to_s3.mts"
Cohesion: 0.22
Nodes (9): argv, COMMIT, __dirname, env(), ImgCacheRow, LIMIT, main(), flush() (+1 more)

### Community 154 - "updates"
Cohesion: 0.20
Nodes (9): dependency-name, versions, interval, updates, directory, ignore, package-ecosystem, schedule (+1 more)

### Community 155 - "gelato-quote.ts"
Cohesion: 0.27
Nodes (6): ADDRESSES, QuoteAddress, quoteAddressFor(), QuoteInput, quotePrint(), base

### Community 156 - "CatalogueCache"
Cohesion: 0.36
Nodes (5): CatalogueCache, ItemRow, setup(), FULL, setup()

### Community 157 - "institution-names.ts"
Cohesion: 0.33
Nodes (8): INSTITUTION_NAMES, institutionName(), museumByHost(), SMITHSONIAN_MUSEUMS, smithsonianMuseum(), TAINACAN_MUSEUMS, SMITHSONIAN_MUSEUMS, TAINACAN_MUSEUMS

### Community 158 - "img-origin-failures.test.ts"
Cohesion: 0.18
Nodes (4): sharp@^0.35.5, sharp, startFakeOrigin(), JPEG

### Community 159 - "generate-humans-txt.mts"
Cohesion: 0.27
Nodes (9): AI_EMAILS, buildHumansTxt(), Contributor, __dirname, getContributors(), main(), OUTPUT_PATH, roleFor() (+1 more)

### Community 160 - "TranquiloAccountModal.ts"
Cohesion: 0.44
Nodes (9): closeAccountDialog(), dialogHtml(), el(), ensureDialog(), openAccountDialog(), render(), setAccountUser(), signOutHandler() (+1 more)

### Community 161 - "backup-restore-fidelity.test.ts"
Cohesion: 0.20
Nodes (7): _ARRAYS, __dirname, JSONB, RESTORE_COLUMNS, ROOT, SAMPLE, schemaFailures

### Community 162 - "caption-basic-api.test.ts"
Cohesion: 0.20
Nodes (4): db, Item, SCHEMA, Sql

### Community 163 - "wireArtworkImageState"
Cohesion: 0.36
Nodes (6): wireArtworkImageState(), markFailed(), onErrorListener(), recover(), renderFailedUI(), startLoad()

### Community 164 - "Contributing to Tranquilo"
Cohesion: 0.22
Nodes (9): A Note on Maintainership & Reviews, Community, Licensing & Security, Contributing to Tranquilo, How to Contribute, Key Architectural & Design Conventions, Local Environment Setup, Running Tests & Formatting, Scope of Contributions & Catalogue Curation (+1 more)

### Community 165 - "`wikidata-artists.json`"
Cohesion: 0.22
Nodes (8): Compliance, Matching is deliberately conservative, Matching the right person, and admitting when we cannot, Reference data, `ulan-artists.json`, What each record holds, Why we wanted it, `wikidata-artists.json`

### Community 166 - "live-sources.test.ts"
Cohesion: 0.28
Nodes (6): SOURCES, INSTITUTION_HOSTS, EXPORT_SOURCE_NAMES, LIVE_SOURCE_IDS, LIVE_SOURCES, __dirname

### Community 167 - "items-detail-shape.test.ts"
Cohesion: 0.40
Nodes (3): queries, ROW, rows

### Community 168 - "no-analytics.spec.mts"
Cohesion: 0.67
Nodes (3): __dirname, readWithImports(), resolveImportPath()

### Community 169 - "repair_met_artist_prefixes.mts"
Cohesion: 0.22
Nodes (7): AUDIT, AuditRow, COMMIT, ROOT, ROWS, sql, STAMP

### Community 171 - "translations-api.test.ts"
Cohesion: 0.25
Nodes (5): db, get(), mockRes(), SCHEMA, translation()

### Community 172 - "robots.test.ts"
Cohesion: 0.25
Nodes (5): ALLOWED, BLOCKED, __dirname, GROUPS, TXT

### Community 173 - "extract_ulan_artists.mts"
Cohesion: 0.25
Nodes (6): AmbiguousEntry, DRY, MatchedEntry, OUT, ROOT, TERM_FILE

### Community 174 - "Security Policy"
Cohesion: 0.25
Nodes (7): Data & System Scope, In-Scope, In-Scope vs. Out-of-Scope, Out-of-Scope, Reporting a Vulnerability, Security Policy, What to Expect

### Community 175 - "img-cache-alerts.ts"
Cohesion: 0.43
Nodes (4): checkEvictionThrash(), checkRateLimits(), checkShedReasons(), checkTokenBuckets()

### Community 176 - "accounts.spec.mts"
Cohesion: 0.25
Nodes (5): FakeAccount, fakeAccountApi(), FIXTURE, FixtureItem, slideKey()

### Community 177 - "items-updated-at.test.ts"
Cohesion: 0.29
Nodes (6): EXTERNAL_IDS_MIGRATION, MIGRATION, moved(), SERVED_CAPTURE_MIGRATION, Sql, updatedAt()

### Community 178 - "shelf-share-page.test.ts"
Cohesion: 0.33
Nodes (3): call(), db, fakeRes()

### Community 181 - "issue-api-key.mts"
Cohesion: 0.50
Nodes (3): KeyTier, [email, tier, note], sql

### Community 184 - "contact_links"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 185 - "env"
Cohesion: 0.33
Nodes (6): GH_TOKEN, PR_BRANCH, PR_NUMBER, PR_TITLE, PROVISIONING_STRATEGY, env

### Community 188 - "category-pages.ts"
Cohesion: 0.14
Nodes (6): CATEGORY_COVERS, CATEGORY_PAGES, categoryFromPageSlug(), EXCLUDED_CATEGORIES, slugify(), SlugCodec

### Community 192 - "items-manifest-columns.test.ts"
Cohesion: 0.40
Nodes (4): db, get(), MANIFEST_KEYS, mockRes()

### Community 194 - "restore-drill-reminder.test.ts"
Cohesion: 0.33
Nodes (3): ENV, fakeRes(), res

### Community 198 - "PULL_REQUEST_TEMPLATE.md"
Cohesion: 0.50
Nodes (3): Anything a reviewer should know, Testing, What and why

### Community 199 - "StorylineTier"
Cohesion: 0.50
Nodes (3): StorylineTier, Narrative, Structural

## Knowledge Gaps
- **5 isolated node(s):** `RFC-5322`, `Hero`, `Rule`, `Structural`, `Narrative`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1656 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `ref_node_fs` to `SearchControllerHost`, `items-rate-limit.ts`, `ref_node_path`, `db-backup.ts`, `print-quote-api.ts`, `wikidata-client.ts`, `auth.ts`, `img-warm.ts`, `items-listing.test.ts`, `ref_node_url`, `CollectionStore`, `img-origin-fetch.ts`, `[tier].ts`, `logic.ts`, `lib/patreon.ts`, `i18n/index.ts`, `items.ts`, `vocabulary-labels.ts`, `package.json`, `translation-coverage-report.ts`, `on`, `boards-api.ts`, `img-s3.ts`, `t`, `escapeHtml`, `reportError`, `community-partial.mts`, `app.ts`, `verify_feed_fixtures.mts`, `translations.ts`, `posthog.ts`, `source-identity.ts`, `check_vibe_tag_batch.mts`, `lib/storylines.ts`, `img-fetch-guard.ts`, `cloudgear.mts`, `FilterState`, `master-dims.ts`, `sitemap.ts`, `app.ts`, `ItemsApiClient.ts`, `boards-api.test.ts`, `router.ts`, `items-sql.ts`, `lib/shelves.ts`, `v/[slug].ts`, `vite.config.mts`, `submit-collection.ts`, `backfill_artist_raw.mts`, `vercel-deployment-cleanup.ts`, `tea-voice-check.ts`, `profile_item_fill_rates.mts`, `og-slug-image-fetch-headers.test.ts`, `sourceLinks.ts`, `img-store.ts`, `i18n-completeness.test.ts`, `subscribe.ts`, `artist-canonical.ts`, `generate-config.mts`, `base-template.mts`, `items-caller-errors.test.ts`, `ArtworkViewTracker`, `items-abuse-alert.ts`, `ShareService`, `captured-facts.ts`, `client-ip.ts`, `img-object-key.ts`, `setOfWorks.ts`, `OverlayHistoryManager`, `filterUrl.ts`, `img-admission.ts`, `img-visitor-rate-limit.ts`, `ulan-extract.ts`, `translation-coverage-api.test.ts`, `artist-profiles.ts`, `errorState.ts`, `ScrollTelemetry`, `share-links.test.ts`, `term-translations-api.test.ts`, `caption-basic.ts`, `handler`, `safeHttpUrl`, `callApi`, `ScrollDepthTracker`, `auth-api.test.ts`, `blob-ops.ts`, `signup-alerts.test.ts`, `source-health.ts`, `lint-baseline.mts`, `introSlides.ts`, `search-locale-api.test.ts`, `gelato-quote.ts`, `CatalogueCache`, `institution-names.ts`, `img-origin-failures.test.ts`, `backup-restore-fidelity.test.ts`, `caption-basic-api.test.ts`, `live-sources.test.ts`, `items-detail-shape.test.ts`, `translations-api.test.ts`, `robots.test.ts`, `img-cache-alerts.ts`, `items-updated-at.test.ts`, `shelf-share-page.test.ts`, `category-share-page.test.ts`, `patreon-webhook.test.ts`, `set-of-works-chip.test.ts`, `write-endpoints-guard.test.ts`, `img-blob-head-degrades.test.ts`, `category-pages.ts`, `items-manifest-columns.test.ts`, `fakeRes`, `restore-drill-reminder.test.ts`, `cron-dispatcher.test.ts`?**
  _High betweenness centrality (0.339) - this node is a cross-community bridge._
- **What connects `RFC-5322`, `Hero`, `Rule` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `SearchControllerHost` be split into smaller, more focused modules?**
  _Cohesion score 0.06398390342052314 - nodes in this community are weakly interconnected._
- **Why does `Item` connect `Item` to `Item`, `TranquiloShelvesMode.ts`, `TranquiloStorylineMode`, `logic.ts`, `TranquiloShelfMode`, `createSlideBuilder`, `t`, `escapeHtml`, `verify_feed_fixtures.mts`, `TranquiloLightbox`, `app.ts`, `ItemsApiClient.ts`, `TranquiloFeed`, `sourceLinks.ts`, `CatalogueCache`, `ISlideBuilderHost`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Should `Item` be split into smaller, more focused modules?**
  _Cohesion score 0.09407665505226481 - nodes in this community are weakly interconnected._
- **Why does `t()` connect `t` to `SearchControllerHost`, `Item`, `TranquiloShelvesMode.ts`, `on`, `.start`, `TranquiloStorylineMode`, `TranquiloTopbar`, `i18n/index.ts`, `TranquiloSearchBar`, `vocabulary-labels.ts`, `on`, `createSlideBuilder`, `escapeHtml`, `community-partial.mts`, `TranquiloLightbox`, `TranquiloSupportStrip.ts`, `TranquiloTopbar.ts`, `app.ts`, `sourceLinks.ts`, `ShareService`, `errorState.ts`, `callApi`, `TranquiloUpsellToast`, `introSlides.ts`, `TranquiloAccountModal.ts`, `wireArtworkImageState`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `items-rate-limit.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08534850640113797 - nodes in this community are weakly interconnected._