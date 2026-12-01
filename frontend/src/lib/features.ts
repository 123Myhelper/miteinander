/**
 * Feature flags for work that ships in weekly stages. Keep in step with
 * `backend/src/config/features.js`: while a flag is false the feature is shown disabled
 * (with a "coming soon" tooltip) and the API refuses it.
 */
export const FEATURES = {
  // Third account type (docs/organisations.md). Planned December 2026.
  organisationSignup: false,
} as const;
