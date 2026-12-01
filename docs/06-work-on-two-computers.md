# 06 — Same workspace on two computers (office ↔ home)

Tool: `AdminPanel/tools/workspace/workspace.js` (needs only Node.js + git). Run it from the folder that contains
both repos (`collabskool/`, with `AdminPanel/` and `collabskool-app/` side by side).

## How it works
| What | Travels through |
|---|---|
| All code, docs, configs that are in git | GitHub (both private repos), current branch |
| Files git ignores on purpose: `backend/.env`, `admin/.env.local`, Firebase Storage key, `.vercel/`, local uploads… | One encrypted file `AdminPanel/.workspace-secrets/secrets.enc` (AES-256-GCM, key from your passphrase) committed with the code |
| Claude Code project memory (`~/.claude/projects/<workspace>/memory`) | Same encrypted file, so the AI assistant has the same context |
| `node_modules`, `.next`, `dist`, `build`, `.dart_tool`, `android/local.properties`, generated files, demo-photo cache | Not copied — recreated by `npm install`, `flutter pub get`, builds |

The passphrase is never stored anywhere. Use the same one on every computer (at least 10 characters). If you forget it,
run `save` on the computer that has the files with a new passphrase after deleting `AdminPanel/.workspace-secrets/`.

## Daily use
Leaving the office (or home):
```powershell
Set-Location "C:\Users\user\Documents\collabskool"
node AdminPanel/tools/workspace/workspace.js save -m "what I did today"
```
→ encrypts the secret files, commits everything in both repos, pushes the current branch.

Arriving at the other computer:
```powershell
Set-Location "<your folder>\collabskool"
node AdminPanel/tools/workspace/workspace.js load
```
→ pulls both repos and restores the secret files. If a secret file was also changed on this computer, the old copy is kept
as `*.before-sync-<time>`. `load` refuses to run if this computer has uncommitted changes (run `save` there first).

Check anytime: `node AdminPanel/tools/workspace/workspace.js status` (uncommitted / unpushed work, which secret files
are carried, whether the bundle is older than them). `verify` compares the bundle with the files on disk.

## First time on a new computer
```powershell
mkdir collabskool; cd collabskool
git clone https://github.com/vijender3826/AdminPanel.git
node AdminPanel/tools/workspace/workspace.js load --branch setup/local-dev-and-login-fixes   # clones the app repo too
cd AdminPanel/backend; npm install; cd ../admin; npm install; cd ../../collabskool-app; flutter pub get
```
Toolchain (Flutter, Android SDK, JDK 17) and the gotchas are in `docs/02-local-setup.md` and the app's `docs/02-local-setup.md`.
Vercel CLI login is per computer: `vercel login`.

## Rules
- Work on a branch (now `setup/local-dev-and-login-fixes`); `save` pushes that branch. Production deploys (Vercel) happen
  only when the branch is merged into `main` on GitHub.
- Run `save` before switching computers, and `load` before starting work — otherwise git may have conflicts.
- Never commit secret files directly; the encrypted bundle is the only way they leave a computer.
