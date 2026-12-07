# Meta registration measurement

## Decision

Use the browser integration verified in PR #14 and add one server event for a successful, consented registration. Both paths use the same random event ID and the same Meta dataset. The existing marketing switch covers either path. Consent version 3 covers server-to-server sharing. Reuse earlier marketing choices for the Pixel-only configuration.

The server sends the event name, timestamp, event ID, configured site origin, browser user agent, valid client IP when available and Meta click or browser identifiers when available. It excludes form fields, care details, account identifiers and hashed email. The click cookie is first-party, consented and removed when consent is withdrawn. Meta attribution requires a matching signal. Use MyHelper’s own successful registrations for total counts.

The feature defaults to off. A delivery error leaves registration successful. The delivery timeout is three seconds and the application logs only a fixed message, the event ID and HTTP status when available.

## QA and release checks

- Local Chromium QA passed all three synthetic signup scenarios against local substitutes for the Meta SDK and Graph endpoint. The unblocked browser and server paths used the same event ID.
- Use the state-free registration fixture or a separate QA backend. Enable `NEXT_PUBLIC_META_CAPI_ENABLED` at build time and `META_CAPI_ENABLED` on the QA API. Configure both paths for the same dataset. Use an approved test token and `META_CAPI_TEST_EVENT_CODE` in the QA API environment.
- Confirm blocker on and marketing accepted yields one server event. Confirm blocker off and marketing accepted yields matching browser and server event IDs and one counted registration. Confirm marketing rejected yields no event from either path. Check real receipt and de-duplication in Meta before enabling production.
- Confirm the consent banner and privacy notice for DE, EN and FR. Verify the trusted proxy configuration and the client IP reported by Express on Hetzner before enabling the server flag. Keep the token in the backend environment and use the exact frontend origin in `FRONTEND_URL`.
- Use production credentials only on the approved production API. Keep the QA test event code out of production. The API rejects a production configuration containing a QA test code. The frontend flag needs a rebuild. The API flag can be turned off and the process restarted if Meta delivery needs to stop.
