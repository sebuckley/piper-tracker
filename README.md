# React + Vite

## Button styles

Use `btn app-btn-secondary` for secondary actions and add `btn-sm` for compact
controls. Toggle buttons can use `aria-pressed` to show the selected state.
The shared style is defined in `src/styles/buttons.css`.

## Feedback and screenshots

Authenticated application pages include a global feedback button. The Worker
derives the user and family from the Firebase token, stores searchable feedback
metadata in Firestore, and keeps optional screenshots in the private
`piper-tracker-feedback` R2 bucket. Screenshot retrieval is authenticated and
Super Admin-only; object keys are not exposed as public URLs.

Create or verify the private R2 bucket named in `wrangler.toml` before deploying
the Worker binding `FEEDBACK_SCREENSHOTS`. Standard R2 currently includes 10
GB-month and one million Class A / ten million Class B operations in its monthly
free tier, which is comfortably above the intended controlled-beta volume for
3 MB screenshots. Review current [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
before expanding retention or enabling a larger public beta. Do not configure
public bucket access or bucket CORS for this feature.

## Sport calendar appearance

Calendar sport events use the icon and primary colour from their matching
`GLOBAL_TEMPLATES` entry, falling back to the saved sport and then a generic
medal and purple. Existing KV templates are not replaced by code defaults;
pause template edits and preserve existing fields when updating their appearance.
KV updates may take 60 seconds or longer to propagate.

## Calendar editing

Editors can use the plus on a day to create an event with that date selected.
Use the settings button beneath a custom event or beside a cruise-day detail to edit it.
Week cards show the primary event and its timed activities; select a date to see
other all-day events and full activity details. Custom activities can be edited
using their own settings buttons.
Configured cruise ports and sea days appear in their own row above timed activities
in the selected-day view, including the dashboard calendar.
Child devices and viewers remain read-only.
Events created during a holiday are linked to it; family holidays take
precedence over school holidays, and overlapping family holidays require a
choice. The plus on a holiday countdown starts at the holiday's first day.

Linked events and trip timeline items use their parent countdown automatically,
but remain visible and editable on the calendar. Set Countdown visibility to
Show in countdown for a separate countdown, or Hide from countdown to suppress
one. Standalone events retain their existing countdown settings.

To add ports or sea days, edit the holiday and mark it as a cruise. Select each
cruise date and enter its port or mark it as a sea day. Existing holidays are
not identified as cruises automatically. Flights can be added as events or
trip timeline items; their dates and times are local to the airports.
Only the departure date is required for a flight; other details can be added later.
Holiday-linked dates are constrained to the holiday. If an existing timeline
item or cruise day falls outside a changed range, move or clear it before
saving; existing data is not silently moved. Imported holidays cannot be edited
here, and a linked event cannot be saved if its source holiday is unavailable.

## Device access

Owners can rename devices and mark them as child devices in Settings → Device
Settings. Child devices and viewer accounts can browse and request rewards but
cannot access settings or the editing screens. Device access cannot grant more
access than the signed-in account. Changes to the current device are observed
from Firestore while the app is open. Reward requests are stored in the
`familyGroups/{family}/children/{child}/rewardRequests` Firestore collection,
so Firestore rules must allow family members to read and create requests and
owners to remove them.

These are client-side interface restrictions, not a security boundary: enforce
permissions in Firestore rules and on the Worker before relying on them to
protect data.

## Family invitations

Owners can create, list and revoke family invitations. Existing users accept
after signing in with a verified email; invited new users can register through
the invitation link. The Worker validates invitations and assigns membership.

The Worker operations are `POST /api/family/create-invitation`,
`POST /api/family/list-invitations`, `POST /api/family/revoke-invitation`,
`POST /api/family/accept-invitation`, `POST /api/family/register` and
`POST /api/family/change-member`. They require the production registration
Worker baseline and its configured Firebase, service-account and rate-limit
resources.

Deploy the Worker before the frontend. Do not distribute invitation links
until both deployments complete and the production invitation and registration
flows have been validated.

## Local test registration

Local registration is available when the Firebase emulators are explicitly
enabled. Invited registration is also enabled in production, although the
outstanding Storage verification and KV rollout cautions below still apply.

Install the Firebase CLI and a Java runtime supported by the Firebase Firestore
emulator. In one terminal run:

```powershell
firebase emulators:start --only auth,firestore --project demo-piper-tracker --config firebase.emulator.json
```

In another terminal run:

```powershell
$env:VITE_FIREBASE_EMULATORS = "true"
npm run dev
```

In a third terminal start the local Worker:

```powershell
npm run worker:dev:emulators
```

The Worker is required during login to load sport templates, even before a child
exists. A connection-refused error on `127.0.0.1:8787` means it is not reachable;
start it and retry. From the landing page, select **Log in**, then **Register a
test family** to open the separate emulator-only registration page. It creates a local
Auth user and atomically writes an owner profile and family document, including a
new encryption key. The form asks testers to acknowledge that the app is in
development and to share feedback verbally with their inviter. Sign in
afterwards and add your children when prompted.
The last child added is selected by default; choose another if needed, then
select **Continue to app**. Each new
child gets a server-generated ID and a fresh encrypted tracker in local Worker
KV. A tracker that fails to load is never automatically replaced with empty data.
If the tracker is created but the Firestore child write fails, retrying creates a
new ID; the previous encrypted tracker and ownership reservation may remain
orphaned in local KV and Firestore. The emulator
data is separate from live Firebase and is temporary unless explicitly exported.
Profile picture uploads and display are disabled; existing images are not deleted.
`firestore.emulator.rules` is deliberately permissive for local testing only:
**never deploy it**. Remove the environment variable and restart Vite to return
to the existing live Firebase login.

If account creation succeeds but the profile or family write fails, retry the
registration with the same email and password; it resumes only when the user
profile does not already exist. Existing profiles are never overwritten.

The public landing page, login and invited registration are available in
production. The deployed Firestore rules restrict family access, and the
protected Worker checks identity and tracker ownership. Firebase Storage
access still needs independent verification; removing the upload UI does not
restrict direct Storage requests. A hidden URL is not a registration security
control, and removing the signup page does not disable Firebase's direct signup
API. Firebase's client user-signup setting is disabled in production.

### Manual invited-family provisioning

The administrative tool creates a Firebase Auth user and an owner profile
and family document with an encryption key. The profile's `role` is the family
role (`owner`); its separate `Admin` field defaults to `user`. The protected
Worker enforces `Admin: "Super_admin"` for admin endpoints.

Configure [Application Default Credentials](https://firebase.google.com/docs/admin/setup)
for an administrator authorized to create Auth users and write Firestore, then
run in an interactive terminal:

```powershell
npm run provision:family
```

Check the displayed project and confirm its ID before continuing. The tool uses
a randomly generated password that is not displayed; invite the user to enter
their email and select **Forgot your password?** on the login page to set one.
Configure Firebase email templates and authorized domains before testing this
flow. The tool does not email invitations and refuses to use emulator
environment variables. It does not overwrite existing profiles. If Auth
creation succeeds but the Firestore transaction fails, it reports the user ID
and leaves the Auth account intact for an administrator to inspect and repair.
Ensure direct public signup is blocked through an appropriate Firebase
configuration before treating accounts as invite-only.

### Preparing test invitations

Live invited registration is enabled. Settings has a **Tester invitations** page for a signed-in
user whose Firestore profile has `Admin: "Super_admin"`. The Worker
checks that profile on the server for every key; hiding the section is not the
authorization check. The development Admin panel also includes this section.
It uses the Firebase project currently configured for the app, not the panel's
Worker approval environment selector. The server-side
`INVITATION_CREATION_ENABLED=true` flag is required and defaults to off.
Do not enable it against live data while existing rules permit profile changes
or before auditing existing administrator profiles.

An administrator with Firebase Admin credentials can alternatively prepare an
individual 30-day key with `npm run invite:create`, using the Application
Default Credentials and project confirmation described above. This CLI relies
on its credentials, not the Firestore `Admin` field. Both methods show the key
once; share it privately and do not commit it. Firestore stores only its
SHA-256 hash in `registrationInvitations`. The deployed rules deny client access
to that collection.

For local development, start Auth and Firestore in the emulator terminal:

```powershell
firebase emulators:start --only auth,firestore --project demo-piper-tracker --config firebase.emulator.json
```

In another terminal start the local Worker with both server-side flags:

```powershell
npm run worker:dev:emulators -- --var INVITATION_CREATION_ENABLED:true --var INVITED_REGISTRATION_ENABLED:true
```

In the Vite terminal set `VITE_FIREBASE_EMULATORS=true` and
`VITE_INVITED_REGISTRATION_ENABLED=true`. Sign in with an **emulator** account
whose emulator Firestore `users/{uid}` profile has `Admin: "Super_admin"`,
then open Settings → Tester invitations. Live profiles are not copied
into the emulator. These flags enable only the local processes; the regular
emulator rules are permissive and must never be deployed.

The Worker registration service and unlinked `/#/invite/register` form are
enabled in production. The Worker uses
`INVITED_REGISTRATION_ENABLED=true` and the frontend build uses
`VITE_INVITED_REGISTRATION_ENABLED=true` as independent opt-in flags. The
hidden address is not a security control, and enabling the flags does not by
itself protect the Worker or prevent direct Firebase Auth signups. The
production invited flow and cross-family denial have been tested with a
temporary account. Storage access and broader abuse controls require separate
review.
The GitHub Pages build reads `VITE_INVITED_REGISTRATION_ENABLED` from the
repository variable of the same name; an unset value leaves the page disabled.
Changing the variable requires a new Pages build to take effect.
The registration endpoint requires the Worker rate-limit binding in non-emulator
mode. It limits attempts by Cloudflare-provided client IP to 10 per minute per
Cloudflare location; shared IPs share this allowance. The limit is approximate,
not global or a replacement for monitoring, invitation keys, or Firebase Auth
abuse controls. See [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

The registration service reserves each invitation before creating the Auth
account. On a failure it leaves the reservation in place for administrative
review and logs the reserved UID, not the password or invitation key. A lost
response can also mean the account was successfully created. Do not retry
blindly, release the reservation, or delete an account without first verifying
the outcome. The administrator should check the invitation status and reserved
UID, the corresponding Auth account, user profile and family document, and
whether a registration is still running. If the invitation is `used`, the
tester can try signing in or using password reset. If it is `reserved`, stop and
review the partial state before deciding how to repair or replace it; there is
currently no automated recovery tool.

To exercise the Worker service against real emulator Auth and Firestore in an
isolated demo project, run with the Firebase CLI and Java installed:

```powershell
firebase emulators:exec --only auth,firestore --project demo-piper-invitation --config firebase.invitation-emulator.json "node --test tests\workerRegistration.test.mjs"
```

These emulators use separate ports from the normal development emulators. The
test creates and removes its own test records and does not deploy anything live.
The older Functions implementation is retained for comparison and its own
tests; the frontend no longer calls it.

### Worker service credentials

The Worker uses a Google service account for trusted Firestore transactions and
Firebase Auth user creation; these privileged calls bypass Firestore security
rules and are controlled by Google IAM. The service account key JSON must be a
Worker secret named `GOOGLE_SERVICE_ACCOUNT`, never a frontend variable,
Wrangler `vars`, repository file, command argument, or chat message. Verify the
project, Worker and deployment target before using Cloudflare's documented
secret workflow. A `wrangler secret put` immediately creates and deploys a
version; use the documented staged version workflow if deployment must be
coordinated. Emulator mode needs no real credentials and is limited to
localhost and `demo-*` projects.

Use a dedicated service account and a reviewed custom IAM role with only
`datastore.databases.get`, `datastore.entities.get`,
`datastore.entities.create`, `datastore.entities.update`, and
`firebaseauth.users.create`, subject to verifying the current API and IAM
requirements in staging. These Firestore permissions are project/database
privileges, not collection-level isolation: compromise of the secret can
expose or modify other Firestore documents. Restrict key creation, storage,
access, rotation and monitoring accordingly. Follow Google's
[Firestore IAM documentation](https://cloud.google.com/firestore/docs/security/iam),
[Identity Platform IAM documentation](https://cloud.google.com/identity-platform/docs/access-control)
and [Cloudflare secret documentation](https://developers.cloudflare.com/workers/configuration/secrets/).

Firebase Spark includes limited Firestore usage and most Authentication
features. A temporary deployed Worker and isolated Firebase and D1 resources
were used to test invitation creation, one-use registration, tester login,
child creation, concurrent writes and cross-family denial with synthetic data.
The test users and documents were removed, the temporary Worker was deleted and
its service-account key was revoked. A separate synthetic production
registration test has since passed and its test records were removed.
Cloudflare and Firebase quotas apply. Workers Free has a limited per-request
CPU budget, so measure RSA signing and the complete flow in staging before
assuming it fits. A dedicated service account and custom role are configured,
and the live Worker has a service-account secret.

The Worker config enables structured logs and samples 1% of traces. Invocation
logs are disabled, but sampled traces include request URLs and may include
identifiers and query strings. Restrict dashboard access, review retention and
costs, and do not send passwords, invitation keys or tokens in URLs or logs.
Registration error logs contain a reserved UID for recovery.

### Firestore access rules

`firestore.rules` is deployed in production. It restricts family and child
records to the family
assigned in an administrator-provisioned user profile, prevents clients from
changing their family, role, `Admin` field or encryption key, and disables
client-side family invitations. Users can update their own profile and calendar
category preferences. Family members can read calendar sources and
events; only owners and editors can change them. Existing multi-user families
and client-side registration require a separate migration.
Audit existing user profiles and family assignments before any further rollout:
the previous rules allowed any signed-in user to modify them. Device-specific interface
restrictions are not a security boundary; Firestore authorization here uses
the account's family role, not the device's role override.
Test against a copy of existing data and coordinate the rollout with the Worker:
Firestore rules do **not** protect KV directly. The Worker in this repository
verifies Firebase identity and roles, checks server-managed
`trackerOwners/{childId}` documents for child access, and denies unknown routes.
The app sends Firebase ID tokens to Worker endpoints; new child IDs and their
ownership records are generated by the Worker. Child creation rules require a
matching trusted reservation, including for previously used child IDs. Existing KV keys stay
unchanged. Coordinate any future migration with the Worker as described below.

### Maintenance freeze preparation

The Worker supports `MAINTENANCE_MODE=true` to reject all requests with HTTP
503, except CORS preflight. This includes reads that normally seed templates or
rewards, registration, and tracker writes. Unset or `false` preserves normal
behavior; any other value fails closed. The separate
`firebase.maintenance.json` selects deny-all `firestore.maintenance.rules`,
which blocks client Firestore reads and writes. Apply these controls deliberately
as part of a coordinated maintenance window.
Maintenance and normal rules passed local emulator tests, and an isolated Worker
with no production bindings passed deployed on/off checks.

These controls do **not** alone prove a complete freeze. Firestore rules do not
block service accounts or other privileged writers, and do not disable Firebase
Auth signup. Stop and inventory those writers and direct administrative access,
disable direct signup separately, and close app sessions, including devices
with queued offline writes. Check every Worker route and version URL that could
reach live data. Worker deployment propagation and in-flight requests require
draining and verification; never split traffic with a writable version during
the freeze. Firestore rule changes can take up to a minute for new queries and
up to ten minutes for active listeners to propagate; see
[Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started#deploying_rules).
Verify both controls are effective before taking fresh backups.

Version URLs can run old Worker versions with production bindings and bypass
both maintenance and the new authorization. The checked-in `wrangler.toml`
explicitly sets `preview_urls = false`. Verify Version URLs are disabled before
relying on the freeze or inviting users, including after deployment. An isolated
test confirmed that disabling the setting eventually made an old Version URL
unreachable; the change did not take effect immediately. See
[Cloudflare Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/).

Maintenance rules deny reads too, so users cannot use the app during the
window. Coordinate the protected Worker, restrictive normal rules and frontend
before restoring access. A deployment that omits `MAINTENANCE_MODE=true` can
remove the Worker freeze; verify the active configuration at every transition.
Do not treat one request or location as proof that all old requests have drained.

### D1 tracker storage: experimental, not ready for rollout

The Worker supports `TRACKER_STORAGE=d1` with a `TRACKER_DB` D1 binding and
the schema in `migrations/0001_tracker_state.sql`. This is opt-in. A local
Worker using an isolated remote D1 binding passed authorization and concurrent
write tests; a synthetic 333 KB record was imported into remote D1, copied back
to isolated KV, and restored using D1 Time Travel. A deployed staging Worker
also wrote and read three synthetic records over 350 KB with matching hashes.
Actual production data and the full rollout have not been tested end to end.
The checked-in production configuration has no D1 database binding. Do not
enable the flag or create a production binding until the
following work is complete:

- Complete staging validation of the reviewed KV-to-D1 import and verification
  process described below. Remote synthetic checks do not prove the live
  inventory, real records, full rollout or operational rollback. KV reads may
  return stale values for 60 seconds or longer, including cached missing-key
  results. The ownership mapping tool below does **not** copy tracker contents.
- Freeze all writes for the entire inventory, backup, import and verification.
  Independently verify every `state:` key, its trusted ownership, exact bytes,
  hash and size; resolve missing, duplicate and ambiguous entries. Preserve KV
  unchanged as a private backup, verify all D1 rows and ensure there are no
  extras before switching. Test restoring backups and a rollback before use.
  After D1 accepts writes, the old KV copy is stale: a rollback must preserve
  and verify the latest D1 state while all writes remain stopped.
- Account for the 1,800,000-byte request limit and D1's row limits. Encrypted
  byte arrays may be much larger than their plaintext. Do not omit, truncate or
  silently skip oversized records. Test actual record sizes and Worker CPU and
  quotas in isolated staging.
- Validate the service-account permissions, Firebase Auth administration,
  direct-signup abuse controls, Storage access, profile/role audit, monitoring,
  and deployment and rollback plan against an isolated real project.

A synthetic deployed rollback rehearsal used a protected D1-backed Worker and
staging Firebase, updated a tracker of over 350 KB, captured and copied the
latest D1 bytes into an isolated KV key containing an older version, then
switched to a protected KV-backed Worker. The actual client loaded the latest
state and a different family was denied access. The tested KV key had no
metadata or expiration; other configurations were not rehearsed. This does
not verify production data, a complete operator procedure, or global KV
propagation. KV also lacks D1's revision-preconditioned writes, so a KV
rollback must not be treated as safe for concurrent editing. Never restore the
old unprotected Worker after other families can register.

D1 saves use revision preconditions to reject conflicting writes instead of
overwriting another device's changes. The Worker exposes a quoted
`X-Tracker-Revision` for `If-Match`; the app must not rely on `ETag` because
Cloudflare can weaken that header when it transforms a response. The updated
Worker and frontend must be deployed together. On a conflict or an unconfirmed save, the
app blocks further saves and can download an encrypted snapshot for the same
signed-in account. This copy needs the original family encryption key. **There
is no verified production restoration procedure yet**, and closing the browser
without downloading loses the in-memory snapshot. Do not rely on export as a
complete recovery solution. Discarding changes requires explicit confirmation.
The intended recovery approach is administrator-assisted reconciliation: retain
both the recovery copy and the current saved tracker, and do not replace either
automatically. An isolated deployed Worker and staging Firebase/D1 test used
synthetic data over 350 KB to exercise an app conflict export, offline manual
reconciliation, conditional remote restore, verification, and stale-write
rejection. The administrator's D1 capture and restore functions also passed an
isolated remote D1 test with a synthetic record over 350 KB. The interactive
operator workflow, real-data restore and production rollback remain unverified.

#### Guarded D1-to-KV rollback preparation

`npm run tracker:rollback` captures reviewed encrypted D1 trackers and existing
KV values, then can copy the D1 values into KV. It does not deploy a Worker,
enforce a write freeze, verify ownership in Firestore, or establish that KV has
propagated globally. It does not support expiring or metadata-bearing tracker
keys, legacy plaintext D1 records, or D1 records over 1,800,000 bytes. It refuses
unreviewed or duplicate trackers and changed inventories. A synthetic remote
test covered an existing stale KV key, a new key and a rejected stale retry;
this is not a verified production restore.

1. Stop **all** app and administrative writes, including queued saves, and keep
   them stopped throughout capture, copying and verification. Enforce the
   freeze server-side; this tool only asks for confirmation. Independently
   inventory D1, all KV namespaces and Firestore, verify each child and family
   against trusted records, and protect separate complete backups, including
   Firestore keys and KV metadata/expiration. Do not rely on cached KV reads
   alone. The following file must contain one mapping for every D1 tracker:
   `[{"childId":"reviewed-child-id","familyGroupId":"reviewed-family-id"}]`.
   Save it in a private location outside the repository.
2. Create two separate private directories outside the repository on
   independently protected storage. Restrict access using OS permissions:
   `rollback.json` contains tracker data and the old KV values, which may be
   plaintext. Use a narrowly scoped Cloudflare API token with D1 read and KV
   read/write permissions in `CLOUDFLARE_API_TOKEN`; do not put it in a command
   argument or source control. Run `npm run tracker:rollback` interactively and
   choose `capture`. Confirm the account, database and namespace IDs, ownership
   and freeze. Review `rollback.json`, including every record and target, and
   copy it to the independent backup directory. Verify the two files match and
   retain both alongside the other backups.
3. Run the command again, choose `copy-to-kv`, and confirm the same target and
   freeze. The tool checks the separate capture copies and rechecks D1, KV
   inventory and values before writing. It waits for read-back without
   repeating writes. If a write or verification fails, the result may be
   partial or uncertain: **keep writes stopped**, preserve the capture, inspect
   the actual D1 and KV values, and review a new plan before any retry.
4. Only use a reviewed, protected Worker with the correct KV namespace; never
   deploy the old unprotected Worker after other families can register. Verify
   the latest data through the client and cross-family denial. A successful
   read in one location does not establish global consistency. KV lacks D1's
   conditional writes, so keep writes blocked until a separately verified safe
   recovery path is available; this procedure does not authorize resuming
   concurrent editing on KV.

#### Preparing a conflict recovery offline

The `tracker:recover` tool never contacts a server or writes tracker data. It
helps an administrator compare two encrypted copies and prepare a reviewed
merged copy. It does **not** merge data, back up the server, or perform a
restore. Its output retains the saved record's metadata, including its original
update information. Do not rely on that metadata as the time or identity of a
recovery. The child and family metadata are not cryptographically authenticated:
verify ownership independently, rather than trusting the files alone.

1. Stop all writes to the affected tracker. Preserve the downloaded recovery
   export and independently back up the database. Do not use this process for
   KV or legacy plaintext trackers. Keep writes stopped throughout the review
   and any restore.
2. Create a private directory outside the repository, with access restricted
   to the authorized administrator. On Windows, configure and verify the
   directory's ACL before use; file creation mode alone does not enforce private
   access. Avoid shared or automatically synced locations. This directory will
   contain the family key and **plaintext family data**. Do not send its contents
   to logs, chat, source control, or third-party services.
3. Place `recovery.json` (the downloaded export) and `key.txt` (only the matching
   family's base64 encryption key, obtained securely from its `familyGroups`
   document) in that directory. Verify the child and family IDs against trusted
   records. The administrator needs a narrowly scoped Cloudflare API token with
   D1 read access for capture and D1 write access for restore, supplied in the
   `CLOUDFLARE_API_TOKEN` environment variable in a private terminal. Do not put
   the token in source, command arguments, or chat. Direct D1 access bypasses
   Worker authorization, so independently review the target and ownership.
4. Run `npm run tracker:recover-d1`, choose `capture`, and enter the directory,
   reviewed IDs, account and D1 database. After explicit confirmation, it captures
   the exact current encrypted record, revision and target in `saved.json`,
   `revision.txt` and `capture-target.json`. The command does not overwrite files.
   If it fails after creating a file, use a new directory after preserving inputs.
   Create independently protected copies of those three files and
   `recovery.json` in a separate private backup directory, and verify them.
5. Run `npm run tracker:recover`, choose `inspect`, enter the private directory
   and reviewed child and family IDs, and confirm the plaintext warning. The
   resulting `saved-decrypted.json` and `unsaved-decrypted.json` are separate
   copies for private manual review. If an operation fails after creating a
   file, it may leave partial output; use a new private directory after preserving
   the inputs. Existing output files are never overwritten.
6. Reconcile all fields manually into a new `merged.json` in that directory.
   Preserve unknown fields and review individual entries; matching top-level
   fields alone do not prove a merge is complete. Run the command again with
   `prepare` and the same reviewed IDs. It checks that the inputs, revision and
   review copies have not changed, then creates `merged-encrypted.json`.
7. This is **not an authorization to overwrite production**. After review and
   explicit approval, run `npm run tracker:recover-d1` and choose `restore`.
   Enter both directories and the same reviewed IDs and target. The command
   compares the independent backup copies, verifies the reviewed merge and
   checks the target, revision and exact saved bytes. Its conditional D1 update
   refuses to overwrite a changed tracker and verifies the returned state.
   If a write or verification result is uncertain, keep writes stopped and
   inspect D1 before any retry. Verify the result in the app before resuming
   writes. Keep the encrypted backups; securely handle and remove plaintext and
   key files according to the administrator's retention policy.

The D1 unit tests use `node:sqlite` and require a Node version that supports
it. The Pages workflow uses Node 24 and runs focused authorization, import,
rollback and registration tests before building.

#### Preparing a reviewed D1 import

The import tool reads private backup files, verifies their SHA-256 hashes and
formats, and uses parameterized D1 API queries. It refuses to overwrite a
different existing row, permits retrying already-matching rows, and verifies
that every imported tracker matches and that D1 has no extra tracker rows. It
does not independently inventory KV, verify family ownership, create the
database, apply the schema, back up Firestore, or test recovery. These remain
administrator responsibilities. **Do not use it against production until
tested in staging and the entire rollout plan has been reviewed.**

With all writes stopped, copy the exact current KV `state:` value bytes to a
private file outside the repository. Verify that file independently against
the current KV value and calculate its SHA-256. A prior
`migration-backup:` KV entry may contain older data and is not necessarily a
backup of the current tracker. Keep both that entry and the current KV data
unchanged. Include all `state:` keys from the independently reviewed inventory.

Create a separate private JSON manifest beside the backup files, for example:

```json
{
  "stateKeys": ["state:CHILD_ID"],
  "records": [
    {
      "childId": "CHILD_ID",
      "familyGroupId": "FAMILY_ID",
      "file": "current-tracker.json",
      "sha256": "REPLACE_WITH_REVIEWED_LOWERCASE_SHA256"
    }
  ]
}
```

The `familyGroupId` is a reviewed assertion, not an automatic ownership check;
the separate ownership mapping process must verify it. Files may contain
sensitive data, including plaintext legacy records; keep manifests and backups
private. Use a dedicated Cloudflare API token with D1 read and write permissions
for the intended account, supplied via the `CLOUDFLARE_API_TOKEN` environment
variable in a private terminal, not in source, command arguments, or chat. On
a prepared D1 database with the schema applied and a confirmed target, run:

```powershell
npm run tracker:import-d1 -- C:\private\reviewed-manifest.json
```

The command prompts for the Cloudflare account and database identifiers and
requires explicit confirmation. A network failure can leave a partial or
uncertain import: keep the write freeze in place, inspect the target, and rerun
only with the same verified manifest. The test suite does not prove remote
Cloudflare API limits for actual records or the result of a live import; validate
those in staging.

### Worker protection rollout and existing tracker ownership

The protected Worker and Firestore rules have been deployed, and invited
registration is enabled. The following ownership steps remain relevant to
future migrations. Concurrent KV writes can lose data, and the D1 import and
verification process above is not ready; do not invite testers until that risk
has been addressed.

1. Stop all app writes, signups and administrative tools for the entire rollout.
   Audit existing Firestore profiles, family memberships, roles and `Admin`
   values: the previous rules allowed authenticated users to alter them.
2. Verify the Cloudflare account, production Worker and `TRACKER_DATA` namespace
   in `wrangler.toml`, and the Firebase project and deployment credentials.
   Export and independently verify backups of Firestore and **all** KV values,
   including legacy state and migration backups. Keep exports private and outside
   the repository. Preserve and verify KV metadata and expiration where present;
   a value-only backup does not restore them. Do not proceed without a tested
   restore procedure.
3. Inventory all current `state:` keys using the installed CLI, after verifying
   the account and namespace: `npx wrangler kv key list --binding TRACKER_DATA
   --remote --prefix state:`. Preserve the complete result and independently
   review it against the backup. For every key establish the real family from
   trusted records, not a client-provided child document alone. Resolve orphaned,
   duplicate and ambiguous records manually; never guess.
4. Create a private JSON manifest outside the repository:
   `{"projectId":"piper-tracker","stateKeys":["state:CHILD_ID"],"mappings":[{"childId":"CHILD_ID","familyGroupId":"FAMILY_ID"}]}`.
   Include every inventoried state key exactly once. With Firebase Admin
   Application Default Credentials, run
   `npm run tracker:map-ownership -- C:\path\to\reviewed-manifest.json`.
   The command requires interactive project confirmation, scans family child
   IDs for duplicates, checks the mappings and creates or verifies up to 200
   ownership documents atomically. Existing conflicting mappings abort the
   transaction. It does not verify that the supplied inventory or backup is
   complete; an administrator must do that. Keep all writers stopped.
5. Deploy the draft Firestore rules, protected Worker and matching frontend as
   a coordinated change, still with invited
   registration and invitation creation flags off. The Worker configuration
   must use the correct Firebase project and web API key, and its reviewed
   service-account secret is required for new-child reservations even while
   registration is disabled. Never deploy with
   `FIREBASE_EMULATOR_MODE=true`; that mode is for localhost/demo projects only.
   Restrict direct Firebase signup and Storage separately. Old cached frontends
   cannot call the protected Worker without tokens, so plan for a maintenance
   window and refresh clients.
6. With isolated test accounts, verify owner/editor/viewer and super-admin
   permissions, cross-family denial, new child creation, existing encrypted and
   legacy tracker reads, writes and login. Compare restored data to backups.
   Resume writes only after the checks pass; keep registration disabled until
   the remaining invitation and abuse controls have been independently reviewed.

KV is eventually consistent: an old value or missing-key lookup may remain
cached for 60 seconds or longer. The existing read-then-write tracker
initialization and legacy migration are not atomic across locations. Keep
writes stopped during migration and avoid concurrent edits; these limitations
remain a production data-integrity risk even after access control is deployed.
Local emulator mode uses separate Auth/Firestore emulators and is not a
production security configuration.

With the Firestore emulator already running at `127.0.0.1:8080`, run:

```powershell
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
node --test tests\firestoreRules.test.mjs
```

The test uses and clears a separate temporary emulator project.

## Admin approval environment

The admin panel is available in the development build. Its approval environment
selector defaults to Development (`http://127.0.0.1:8787`) and can be switched
to the production Worker. The chosen environment is shown on approval pages and
applies to pending lists, approvals, rejections and the template lookup for skill
names. Returning to the panel keeps the selection; opening the panel without an
environment in the URL defaults back to Development.
The existing `/api/templates` lookup used for skill names can also seed or
backfill missing templates in the selected environment.

Development requires a local Worker running on the browser's device, for
example with `npm run worker:dev`; its local KV is separate from production.
The placeholder `env.dev` KV IDs in `wrangler.toml` do not configure a deployed
development environment. Developer tools and template editing are not switched
by the approval selector and continue to use the app's normal API.
Production approvals modify live data. The Worker currently does not authenticate
these endpoints, so the development-only admin UI is not a security boundary.

## Legacy tracker-state migration

The app recognizes the original unencrypted child state when all seven tracker
arrays and a numeric `starBalance` are present. On the first load it encrypts
and checks the complete original record using the family's Firestore key. The
Worker checks that the original has not changed, saves a copy under
`migration-backup:<child-id>:<uuid>` in `TRACKER_DATA`, and writes the encrypted
record. The app reads it back and verifies it before enabling changes.

Deploy the Worker before the frontend. Before migrating, independently back up
the current KV record and retain the Firestore encryption key. Close other app
sessions and use one device during migration: KV is eventually consistent and
the hash check is not an atomic compare-and-swap. Verification may need to wait
for KV caches to update. If loading fails, saving is blocked; retry or restore
from the backup rather than creating replacement data.

The migration backup is **unencrypted** and does not expire. After confirming
the encrypted data is correct and storing a secure backup, remove the plaintext
backup from KV when it is no longer needed. The existing Worker routes do not
authenticate requests; restrict access before relying on them for private data.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

# Family Membership Strategy

## Registration Invitations

Registration invitations are used to invite a new family to Piper Tracker.

Flow:

Registration Invitation
→ Invited Registration
→ Account Creation
→ Family Creation
→ Family Owner

Result:

- New account
- New family
- New family owner

This workflow is complete and should remain independent from family membership management.

---

## Family Invitations

Family invitations are a separate feature.

Their purpose is to grant an existing or newly created account access to an already existing family.

Example:

Stephen creates Family A.

Stephen invites wife.

Wife joins Family A.

Result:

- Existing family retained
- Shared access granted
- No new family created

---

## Existing Account Flow

Family Invitation
→ Login
→ Accept Invitation
→ Membership Created
→ Access Granted

No account is created.

No family is created.

---

## New Account Flow

Family Invitation
→ Invitation Link
→ Family-Linked Registration
→ Account Creation
→ Membership Created
→ Access Granted

A new account is created.

A new family is NOT created.

The invited user joins the existing family.

---

## Current Objective

The immediate goal is to support:

- Wife / Partner access
- Parent access
- Carer access
- Family member access

using a simple and secure implementation.

---

## Long-Term Membership Direction

The system should not assume that a user can only ever belong to one family.

Future examples may include:

- Grandparents
- Carers
- Split-family arrangements
- Guardians with access to multiple families

For this reason membership should be modelled separately from authentication.

Current implementation may use a single family relationship.

Future implementation should allow a user profile to be associated with one or more family groups without requiring account migration.

This does NOT require family switching, multi-family UI or advanced membership management immediately.

The objective is simply to avoid architectural decisions that prevent future expansion.

---

## Design Principles

1. Registration creates accounts.

2. Registration invitations create families.

3. Family invitations grant access to families.

4. Family invitations must not create families.

5. Authorization belongs to memberships, not accounts.

6. Family ownership must always be protected.

7. Existing registration functionality must remain unchanged.

The immediate priority is restoring Family Invitations while preserving the now-working production registration flow.

# Family Invitations Roadmap

## Phase 1 - Shared Family Access

Purpose:

Allow an existing family owner to invite another person into an existing family.

Supported scenarios:

- Husband
- Wife
- Partner
- Parent
- Grandparent
- Carer

### Existing User

Invitation
→ Login
→ Accept
→ Join Family

### New User

Invitation
→ Family-linked Registration
→ Account Creation
→ Join Family

No new family is created.

---

## Phase 1 Constraints

To simplify implementation and reduce risk:

A user may belong to only one family.

If an invited account already belongs to another family:

- Invitation acceptance is blocked.
- Existing family membership is preserved.
- No automatic transfer is performed.

This limitation is intentional for the initial release.

### Phase 1 implementation

The family invitation flow uses separate Worker endpoints and
`familyInvitations` documents; it does not use or change registration
invitations. Owners create a seven-day, single-use invitation for an email
address and manually share its link. The recipient signs in or creates an
account, verifies that email address and accepts the invitation. The Worker
updates the family member list, the user's single-family assignment and the
invitation together. A user assigned to another family is not moved.

Owners can revoke pending invitations and change or remove members; the last
owner cannot be removed or demoted. Removing a member blocks future authorized
access but does not erase previously cached data or encryption keys. If account
creation is interrupted, the result may be uncertain: try signing in rather
than creating another account, or ask the owner for a new invitation. Client
writes to invitations and membership remain denied by Firestore rules.

These changes require a coordinated Worker and frontend deployment; local
source changes do not mean the production feature is enabled.

---

## Phase 2 - Multi-Family Memberships

Future consideration only.

Potential examples:

- Grandparents
- Shared custody arrangements
- Carers
- Guardians
- Extended family members

The data model should avoid preventing this future enhancement.

However, multi-family memberships are not required for the first release of Family Invitations and should not delay implementation.

#Recognition & Star Awarding Philosophy

Piper Tracker is designed around the idea that families naturally recognise positive moments before they think about categories.

Most parents, grandparents and carers do not think:

"I need to create a Behaviour item."

or

"I need to create an Achievement item."

Instead they think:

"My child has done something good and I want to recognise it."

For this reason Piper Tracker should always provide a simple and obvious route to award stars.

User Mental Model

The primary action is:

⭐ Add Star

The user should not need to understand the internal data model before rewarding a child.

System Model

Behind the scenes stars may be associated with rich data structures:

Star
├─ Behaviour
├─ Achievement
├─ Sports Feedback
├─ Learning
└─ Other

However these categories exist to support reporting, progress tracking and analysis.

They should not become barriers to recognising positive actions.

Behaviour

Behaviour is intended for everyday positive actions such as:

Helping others
Kindness
Listening
Effort
Good manners
Responsibility

These are generally smaller recognition events.

Achievement

Achievements represent larger milestone moments such as:

Certificates
Awards
School performances
Competition participation
Personal milestones
Significant accomplishments

These typically carry greater significance than a standard behaviour star.

Sports Feedback

Sports Feedback is a specialised pathway designed for:

Coaches
Teachers
Parents wanting detailed progression tracking

Sports Feedback may include:

Skill assessments
Routine assessments
Detailed scoring
Written feedback
Progress evaluations
Star awards

This pathway is intentionally more powerful and should remain available for advanced users.

User Experience Rule

Users should always have a simple recognition route available before being exposed to advanced categorisation.

A family member who has never used Piper Tracker before should be able to award a star within seconds.

Advanced users should then be able to enrich that recognition with achievements, sports feedback, scoring and detailed comments.

Family Relationships

Accounts and relationships are separate concepts.

Users may select relationship types such as:

Mum
Dad
Grandparent
Guardian
Other

Alongside relationship type, users may specify their preferred family display name:

Examples:

Mummy
Daddy
Grandma
Grandad
Nana
Pops

Relationship Type controls permissions and system behaviour.

Display Name controls how the user is presented to children and other family members.

Example:

⭐ Star awarded by Daddy
 

while the underlying account relationship remains:

Relationship Type = Dad
Design Principle

The system should support both user types:

Simple Family User

Wants to:

Award stars
Add rewards
See progress
Advanced User

Wants to:

Track sports progression
Record detailed feedback
Score skills
Review performance history
Monitor long-term development

Simple users should never be forced into advanced workflows.

Advanced users should retain access to the full feature set.