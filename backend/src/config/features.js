/**
 * Feature flags for work that ships in weekly stages.
 *
 * A feature that is not finished stays `false`: its tables may exist and its code may be deployed,
 * but the API refuses it, so production behaves exactly as before. Flip the flag in the same
 * commit that finishes the feature. Keep `frontend/src/lib/features.ts` in step.
 */
const FEATURES = Object.freeze({
  // Third account type (docs/organisations.md). Planned December 2026.
  organisationSignup: false,
  // Keep off until the frontend notice and a Meta Test Events run are verified.
  metaConversionsApi: process.env.META_CAPI_ENABLED === 'true',
});

const isEnabled = (name) => FEATURES[name] === true;

/**
 * Express middleware: answers 404 FEATURE_DISABLED while the feature is off.
 */
const requireFeature = (name) => (req, res, next) => {
  if (isEnabled(name)) return next();
  return res.status(404).json({
    success: false,
    error: { code: 'FEATURE_DISABLED', message: 'This feature is not available yet.' },
  });
};

module.exports = { FEATURES, isEnabled, requireFeature };
