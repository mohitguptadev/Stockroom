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

## Invoices
Use Invoices → Business settings as Owner/Admin to set the seller, optional GSTIN and logo. Save a sale via Invoices → New sale or Update stock → Sale. Each checkout supports up to four distinct items. Prices are before GST. Only administrators can override rates or give a fixed discount. Revenue excludes tax and includes discounts. For product reporting the discount is applied to lines in entry order until exhausted. GST is one optional rate on the discounted subtotal, rounded to paise. This is a basic sales invoice, without statutory tax filing or e-invoicing integrations.
Invoice history groups sale events by user and server commit timestamp. Each line stores a snapshot of customer and business details. Only the seller and admins can read a sale. Activity date edits apply to all lines. Older unbilled movements stay in Activity. Use the share sheet to send PDFs on supported devices. Otherwise attach the downloaded PDF manually to the WhatsApp draft.
The Stockroom deployment already has the included Firebase rules. Keep FIREBASE_WEB_CONFIG in the existing Vercel environment. This source archive excludes .env.local and generated files. Deploy the contents of the Stockroom directory at the repository root.
