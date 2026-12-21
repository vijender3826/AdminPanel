# Demo portrait migration review

This is a local planning tool. It has no database or storage adapter, CLI, apply mode, deletion path or automatic approval. No real user record belongs in a fixture. Do not use the seed, cleanup, account export or server startup scripts to carry out this change.

## Scope

Only the fictional influencers, videographers and general users in the demo definitions can enter review. The separate seed change also supplies portraits for three fictional support agents in future fixtures. Existing agents, brands, brand logos, bank information, contact details and identity fields stay outside this migration. The website never presents these fictional people as public profiles.

The earlier read-only inventory counted 44 manifest users. There were 33 preliminary avatar candidates, including 15 influencers, eight videographers and ten general users. Ten brand accounts use logos. One influencer did not satisfy the initial matching rules and stays excluded. No exact historical marketplace seed markers were observed. Those are historical counts, not an approved change set. Do not infer an account's status from its appearance, nationality, role, test phone prefix or display name.

The storage helper generates random filenames. Neither the path nor a file's presence in the manifest establishes that the current bytes are the historical stock portrait. The review requires independently verified old photo hashes. None are supplied with this code. **Zero changes are authorized or applied.**

## Offline checks

Run from `backend` with the dependencies already present.

```sh
node --test scripts/review-demo-portraits.test.cjs scripts/promotion.test.cjs scripts/showcase-flow.test.cjs
node node_modules/typescript/bin/tsc --noEmit
```

The tests pass synthetic objects directly to the planner. The data-only test imports fictional definitions, checks the bundled JPEGs against the SHA-256 inventory and never imports the seed entrypoint. The mock API harness intercepts module imports including configuration, models, router and browser APIs. It does not evaluate MongoDB queries or verify real device associations.

## In-memory contract

See [review-demo-portraits.cjs](../backend/scripts/review-demo-portraits.cjs) and the [synthetic fixture](../backend/scripts/review-demo-portraits.test.cjs). No exported user data is necessary for review.

| Input | Expected contents |
| --- | --- |
| `definitions` | Versioned `INFLUENCERS`, `VIDEOGRAPHERS`, `USERS` arrays in original order. Ordinals determine demo email markers. |
| `snapshot.users` | Complete lookup set with string IDs, role, first and last name, username, email, avatar and revision timestamp. Never include authentication fields. |
| `snapshot.records` | Original model rows for User, Influencer, Videographer and any other relevant profile models, plus the exact `_files` entries. IDs are lowercase 24-character hex strings. |
| `snapshot.profiles` | All linked role documents with model name, ID, owner ID, revision and the linked Instagram picture if present. Include other owners for overlap checks. |
| `evidence.origins` | Explicit trusted HTTPS media origins. Relative local uploads are accepted under the demo avatar path. |
| `evidence.files` | Existing exact URLs paired with observed SHA-256 digests. Treat URLs as sensitive. |
| `evidence.stockDigests` | Separately reviewed historical stock SHA-256 values. Never derive approval by copying the current file hashes. |
| `evidence.replacements` | Approved asset name and digest pairs from [the local inventory](../backend/scripts/demo-portraits.sha256.json). |

The report contains counts and reason codes, opaque review fingerprints, role, replacement filename and proposed field names. Filenames are based on fictional seed names. Keep the report internal. A fingerprint binds observed fields and timestamps to the proposed image. It is a comparison aid, not authorization. The tool cannot independently establish the completeness or truth of the supplied snapshot. Stop the review for missing users, partial manifests, uncertain ownership or any unresolved discrepancy.

## Separate future decision

1. Obtain approval for a fresh read-only inventory and independently verify that each account is still used solely for QA. Hold any reassigned or active real account. Validate original stock bytes, replacement hashes and all references including campaign snapshots. No approvals may be inferred from the initial count.
2. Review a redacted per-row diff. Keep private backups of the exact old fields, versions, file references and manifest in approved storage. Require separate authorization for any write-capable tool or operation.
3. If a later migration is authorized, use new immutable objects and conditional writes bound to the exact approved current fields, owner and revision. Replace only the demo avatar and the same already-linked Instagram picture. Treat linked updates and manifest tracking as one consistent change. Reject a changed precondition, missing link or unexpected result. Never overwrite an object, change a name or delete an account.
4. Confirm role IDs and other fields are unchanged, prior app and website access controls still hold, and a repeat review produces no new action. Roll back using the saved values only where the approved new version is still current. Retain originals for recovery. Old-object removal requires a complete reference check and separate approval.
