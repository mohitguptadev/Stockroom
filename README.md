# Activity update
Stock in appears under Purchases. Sales and purchases can be recorded with a transaction date (IST). Owners and admins can correct the date from Activity without changing stock or original recording time. Activity CSV respects the current filters. Theme preferences are stored per browser. Rules are already published for Stockroom. If moving to another Firebase project deploy the bundled rules first.
Do not upload .env.local to GitHub.

# Quick start

Extract the ZIP and open the Stockroom folder in VS Code. Use Node.js 22 or newer and Python 3.

```sh
npm ci
npm test
node --env-file=.env.local build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On macOS or Linux use python3 if needed. Visit http://127.0.0.1:8000 and use your existing Stockroom login. The included .env.local contains the Firebase web client configuration for the LIVE project. Any changes to inventory or team membership affect the live workspace. Use a separate Firebase project for experiments. No passwords, private keys or inventory data are included.

For Vercel, keep the existing FIREBASE_WEB_CONFIG environment variable and use npm run build. No need to recreate the database or republish rules for local use.

# Stockroom Team
Deployed at https://stockroom-cloud.vercel.app/

## Onboarding
Open Team as the owner, choose Add employee and enter a new email, name and role. Confirm only accounts you intend to grant access to. No email is sent automatically. Employees open the sign-in page, enter their registered address and click Set or reset password. They follow the Firebase email to set their own password. Never share the owner's credentials.

Owner manages both roles. Admin manages staff, suppliers, products and reports. Staff can see catalog and stock, record stock in, stock out and sales, and see their own movements. Disable a member for reversible suspension. Remove access deletes the membership only, leaving Firebase Authentication and history intact. To reinstate a removed user, an owner must restore the team document under the same UID in Firebase. Creating the same email again will fail.

## Data model
The original workspaces/main document remains read-only to the owner. The first owner login creates private/catalog and items atomically from this original workspace. For a separate fresh installation, provision the owner UID in admins and create a workspaces/main document with p, s and logs as empty arrays, next as 1 and demo as false before first use. Never reset private/catalog on an existing installation.
Items hold public-to-team fields and current quantities. The private catalog holds metadata, costs, suppliers and legacy records. Only items.q is authoritative. New adjustments pair a quantity change and an immutable events document inside a single Firestore transaction. The backend checks the caller, timestamp, item, type, price and delta. Original events lack employee attribution. Reports use current costs to estimate gross profit and group activity by recorded email. Stock in/out events track units without calculating purchase amounts. The report loads full history, suitable for small teams. The legacy catalog still uses a single document, so Firestore size limits apply.

## Development
Use Node 22+, npm ci, npm test. Set FIREBASE_WEB_CONFIG to the Firebase web configuration JSON for your project and run npm run build. Vercel serves dist. No account secrets are included. Use the dedicated project with Email/Password enabled and deploy firestore.rules separately. Do not replace unrelated database rules.
Run permissions.mjs only against an isolated local Firestore emulator at 127.0.0.1:8190. The tests clear the demo-stockroom emulator data. Start the emulator with project ID demo-stockroom, then run node permissions.mjs from this folder.
