// This module lives only on the QA branch for the draft Pixel pull request.
export function isRegistrationQaPreview(): boolean {
  return process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'qa/meta-pixel-pr14';
}
