# Security Review

Read-only security review of the current working tree for Piper Tracker.
No production Firebase, Cloudflare, or user data was accessed.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | `worker/accessPolicy.js` | 63-67 | Child-device viewer restrictions are enforced only in client state. Worker authorization trusts only the Firebase account role, so a person using an owner/editor session can bypass the child-device UI and make direct authorized writes. Firestore authorization also ignores device restrictions. | 9/10 |
| 2 | 🟡 MEDIUM | `src/store/slices/marketplaceSlice.js` | 6-7 | Marketplace listings and drafts use global, account-independent localStorage keys. The route supplies the fixed identity `local-parent`, allowing another account on the same browser to read, edit, and delete marketplace data left by an earlier account. | 10/10 |

## Supporting Evidence

### 1. Child-device restrictions are not a backend security boundary

- `src/utils/devicePermissions.js:1-4` reduces child devices to the viewer role in client state.
- `src/components/settings/DeviceManagement.jsx:234-238` describes child devices as browse/request-only.
- `worker/firebaseIdentity.js:89-95` derives the principal from Firebase identity and the user's Firestore profile.
- `worker/accessPolicy.js:63-67` authorizes child writes from the account role and family ownership only.
- `firestore.rules:18-19` and `firestore.rules:81-85` authorize by family and account role without considering `deviceId`, `isChildDevice`, or approval state.

**Impact:** A child or other person with access to an adult's signed-in session can bypass the UI and modify or delete family data through direct Worker or Firestore requests. The family encryption key is also available through family data, so device-level restrictions do not protect encrypted child tracker content.

**Recommended remediation:** Enforce approved device membership and effective role server-side. Permissions should be the intersection of account role and device role. Do not expose the shared family decryption key to child-view sessions; use role-specific or per-child protected access where appropriate.

### 2. Marketplace storage is shared across browser accounts

- `src/store/slices/marketplaceSlice.js:6-7` defines global storage keys.
- `src/store/slices/marketplaceSlice.js:60` and `src/store/slices/marketplaceSlice.js:76-78` read and write account-independent localStorage data.
- `src/store/slices/marketplaceSlice.js:234` initializes the shared listings for every account.
- `src/components/marketplace/Marketplace.jsx:287` defaults the seller identity to `local-parent`.
- `src/App.jsx:467` renders the marketplace without supplying an authenticated identity.
- `src/store/slices/authStoreSlice.js:65-68` logs out without clearing marketplace storage.

**Impact:** Another authenticated account using the same browser can see, edit, or delete marketplace listings and drafts belonging to a previous account. Listings can contain descriptions, images, and collection-location data.

**Recommended remediation:** For any production marketplace, persist listings in an authenticated backend with server-enforced ownership. If local-only operation is retained, namespace and encrypt storage by Firebase UID/family and clear or isolate it during logout.

## Not Verified

- Deployed production Firestore rules and Cloudflare Worker bindings/secrets.
- Production registration rate-limit behavior and configuration.
- Effective Firebase Storage rules and direct Firebase signup controls.
- Production endpoints, provider logs, backups, recovery, and rollback state.
- GDPR/legal compliance. That requires organizational and legal review in addition to technical controls.

The Worker uses wildcard CORS in `worker/piper-worker.js:22-27`. This is not independently exploitable without a valid bearer token, but it broadens the impact of a stolen token.
