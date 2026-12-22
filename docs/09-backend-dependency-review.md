# Backend dependency review

The existing installation reported **71 findings, including 46 high and 7 critical**. The table uses the earlier local npm advisory log and installed dependency tree. The counts include inherited findings. They are neither a count of reachable application defects nor a complete production-only audit. No package metadata was submitted for a new audit. There was no dependency installation, automatic fix or exploitation test as part of this review.

## Critical packages in the existing installation

| Component | Runtime relevance and action |
| --- | --- |
| [mongodb](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) 7.0.0 and nested 6.20.0 | Both the direct driver and Mongoose use MongoDB. Prioritize the SRV validation fix. The advisory lists 7.8.0 as the fixed line. Review the [timeout issue](https://github.com/advisories/GHSA-77w5-j825-v4qm) too. Resolve nested versions through compatible parent updates. The local DNS refusal is a separate symptom. |
| [mongoose](https://github.com/advisories/GHSA-pcrw-h46h-c93h) 8.20.2 | The countDocuments filter protection issue matters where filters depend on input. Update beyond the affected versions, at least 8.24.3 for this particular advisory, and verify every related advisory and driver resolution. The showcase constructs its own pipeline and parses only a bounded integer. |
| [proxy-addr](https://github.com/advisories/GHSA-jqcg-44mw-7w3h) 2.0.7 | Express request attribution can matter to rate limits. The application conditionally trusts one proxy hop. The specific mapped-subnet configuration in the advisory was not established here. Review the deployed proxy chain and update Express and its dependencies. |
| [protobufjs](https://github.com/advisories/GHSA-xq3m-2v4x-88gg) 7.5.4 | Resolved through Google and gRPC packages. Review parent updates, especially if definitions can come from outside the application. No externally supplied schema path was demonstrated. |
| [fast-xml-parser](https://github.com/advisories/GHSA-m7jm-9gc2-mpf2) 4.5.3 and 5.2.5 | Storage SDK dependencies. Update both parent trees and test supported storage providers. The advisory concerns XML processing. Presence alone does not establish that public profile input reaches that parser. |
| [websocket-driver](https://github.com/advisories/GHSA-v36f-rjg3-3v46) 0.7.4 | Resolved through faye-websocket. Confirm actual transport usage. Socket.IO uses a different stack and also has high findings. |
| [tar](https://github.com/advisories/GHSA-23hp-3jrh-7fpw) 6.2.1 | Primarily relevant to native package installation here. Upgrade the parent dependency and test clean builds in an approved environment. No public archive ingestion was confirmed. |

## Other runtime priorities

The existing API parses requests, accepts uploads in memory, serves realtime chat, sends mail and makes outbound requests. Prioritize [body-parser](https://github.com/advisories/GHSA-27r3-jxmh-p828), [Socket.IO parsing](https://github.com/advisories/GHSA-2m8v-j782-fhvr), ws, Axios and Nodemailer updates alongside the database changes. Review [Multer upload handling](https://github.com/advisories/GHSA-5528-5vmv-3xc2) separately because the installed 1.x line warrants replacement even if omitted from an audit summary. Verify request, file and connection limits with legitimate inputs.

Use a separate reviewed dependency change. Resolve supported parent versions together, confirm actual lockfile resolutions including duplicate versions, run an authorized production-only audit in an approved environment and regression-test authentication, public detail visibility, uploads, storage, chat, mail, payments and API startup against isolated services. An advisory's first patched version is not a recommendation to pin it as a universal fix. Do not run a forced automatic upgrade.
