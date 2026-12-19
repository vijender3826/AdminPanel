# Private creator leads and staging role fixtures

## Creator leads
Open Admin Panel → Influencer Management → Private Creator Leads. Sign in with an active Admin or Super Admin account. Upload India-Instagram-Creators-With-Profile-Images.csv from your private Library. No data file or contacts belong in Git. The screen shows discovered Instagram handles, niche, source, and any reported follower figure without marking them verified. Photos are opt-in per viewing session and loaded from their external source, not stored as images. A blank photo stays blank. Import is keyed by lowercased Instagram username; repeating the import updates the private lead, not any user. The API uses a separate private_creator_leads collection and creates no login, marketplace listing, or notification.

## Demo role fixtures
From backend, run:
    node -r ts-node/register src/scripts/seed-staging-role-fixtures.ts --validate-only

This verifies the fixture shape without any database connection. To stage actual records, start a dedicated local MongoDB replica set and supply COLLABSKOOL_DEMO_MONGO_URI (for example mongodb://127.0.0.1:27017/collabskool_staging_demo?replicaSet=rs0). Set NODE_ENV=development. Point the staging API only at that same isolated database, then run:
    node -r ts-node/register src/scripts/seed-staging-role-fixtures.ts --apply

The script rejects remote URLs and all other database names. It creates five fictional users and four associated profiles, skips its exact existing fixtures, and never uses the configured application DB as a fallback. These are role data fixtures, not sign-in credentials: notification flags are disabled, no OTPs are generated, and generated passwords are discarded. Never configure SMS or real mail providers in the staging app.

