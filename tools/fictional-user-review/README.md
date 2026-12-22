# Fictional user replacement review

This separate, offline model answers one question. Can a specified set of fictional account bundles be reviewed alongside independent fictional replacements without involving any other owner or protected record in the supplied synthetic graph?

**This tool cannot migrate accounts.** It accepts in-memory synthetic data only. It has no environment or input-file loader, command line, application imports, network, database, file storage, backup writer, apply, cleanup or rollback operations. Nothing imports the earlier portrait planner. The only runtime dependency is Node's built-in crypto module for content comparison.

## Local review

From the AdminPanel root, with the installed Node runtime, run the following command.

```sh
node --test tools/fictional-user-review/planner.test.cjs
```

1. Open [the fixture builder and scenarios](planner.test.cjs). Read `person`, `fixture` and `withRecovery` before reviewing the cases. All labels and bodies are invented. Do not supply personal data, real identifiers, exports, access URLs or file contents.
2. Compare the [source map](SOURCE-MAP.md) with the narrower relation vocabulary at the top of [the planner](planner.cjs). It is intentionally a projection. Nothing here discovers relationships in an external system.
3. Inspect the success assertions for each role and the two-user example. The report binds each mapping to a digest and shows counts by type on both sides. It gives no executable operations or account identifiers. The test harness builds the recovery evidence before simulating drift.
4. Inspect the negative cases. A missing or contradictory prerequisite returns just `BLOCKED` and one reason. The first blocker stops the whole batch, including previously valid mappings. Removing a blocker in a fixture may reveal another one.

There is no need to boot the app, import server configuration, build the website or run a seed script. Tests use only Node built-ins and the two local JavaScript files.

## Decision rules

| Gate | Required evidence in the synthetic model |
| --- | --- |
| Coverage | Exact version, complete declarations for models, incoming references, snapshots, file aliases, external systems and retention, an empty unknown list and a matching fingerprint for the whole current inventory. Missing or unexpected fields are rejected. |
| Identity | One explicitly paired legacy demo user and one new fictional user of the same role. User ID, identity tags, owner, model, revision, references and content must agree with the source attestation. Each selected row requires its own unique confirmed evidence. No name, age, email domain, photo appearance or inactivity heuristic qualifies an account. |
| Independence | IDs, per-field identity tags and physical file labels must be unique across the two graphs. No existing role or account ID is transferred. Existing file content cannot be reused for a replacement. Multiple links to one file within one exclusive bundle are counted once. |
| Ownership | A user owns itself. There must be exactly one matching role profile for influencer, brand or videographer, and none for a general user. The profile's user link and owner must agree. Files require both an ownership assertion and an actual path from the owner. Disconnected claims block review. |
| Relationships | Every declared slot has a known cardinality and target kind. Explore the connected component in both directions with a visited set. Cross-owner paths, even between two selected demo users, are blocked. Unresolved references, unknown types, duplicates or incomplete fields block the batch. |
| Protected history | Only User, matching role profile and exclusively owned File nodes may count toward a proposal. Campaigns, assignments, metrics, messages, entitlements, notifications, ledger entries and restricted records are blocking boundaries. No payment, KYC, chat, entitlement, referral, OTP, login, device, session, notification or consent information is inherited. |
| Recovery | The backup and isolated rehearsal must match the same versioned review binding. Require a complete, separately represented copy and a completed, conflict-free rehearsal. Compare canonical digests of every current row, including untouched peers, original references, revisions and synthetic file bodies and generations. Shared nested objects, omitted rows, extras, stale media and changed peers are rejected. |

## Contract and limits

The only public functions are `review(input)` and `fingerprint(value)`. Inputs are plain in-memory data from the synthetic test harness. IDs, labels and file bodies use the `mock-` namespace. A file's canonical `object` label stands for one resolved object across all aliases. No code here can establish that two actual URLs resolve to the same file. Do not put unresolved values into pretend labels. Mark coverage incomplete instead.

`current` includes selected users, surrounding peers and boundary nodes. `fictional` is an independent, fully paired proposal. `pairs` specify exact roots, and `manifest` contains the reviewed source component only. A stable digest binds the entire fixture, coverage and proposal. Object keys are sorted and list order is significant. Success yields `REVIEW_ONLY`, never approval. A report's group digests can be compared locally with the fixtures without returning raw identities.

**Evidence limitations.** The test helper deliberately creates its own simulated attestations and restore copies. Checksums detect mismatches. They cannot prove provenance, backup durability, external ownership, retention clearance, actual restore capability or a complete inventory. No external recovery was attempted. A true unknown left out of both a fixture and its declarations cannot be detected by this code.

A production decision remains blocked by the absence of independent identity evidence, complete cross-system reference and object inventories, retention and consent review, independently verified backups and an isolated recovery rehearsal. A real database snapshot, provider inspection and signed-app behavior are outside this offline exercise. The model is unsuitable for approving removal of real or ambiguous users.
