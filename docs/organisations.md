# Organisation sign-up (third account type)

Status: **in development, switched off.** Planned December 2026 (plan weeks 2–5), from slide 15 of the
partnership proposal ("Not everyone signing up is a person").

Until it is finished the feature flag `organisationSignup` stays `false` in both
`backend/src/config/features.js` and `frontend/src/lib/features.ts`. While it is off:

- the registration page shows the third option greyed out, with a "coming soon" tooltip;
- the API refuses `role: "organisation"` and every organisation endpoint;
- the database tables exist but stay empty. The migration only adds tables and one nullable column,
  so nothing that is live today reads or changes differently.

Each weekly stage can therefore go live on its own without affecting current users.

## Who can sign up

| Key | Deutsch | English | Français |
| --- | --- | --- | --- |
| `care_home` | Pflegeheim | Care home | Maison de retraite |
| `outpatient_care` | Ambulanter Pflegedienst | Outpatient care service | Service de soins à domicile |
| `association` | Verein oder Wohlfahrtsverband | Association or welfare organisation | Association ou organisme caritatif |
| `everyday_support` | Anerkanntes Angebot zur Unterstützung im Alltag (§ 45a SGB XI) | Recognised everyday-support provider | Prestataire reconnu d'aide au quotidien |

## How they prove it

At least one identifier, plus one document:

- **Register entry:** register type (`HRB`, `HRA`, `VR`, `GnR`, `PR`), number and register court
  (Amtsgericht), e.g. `HRB 12345`, Amtsgericht Köln.
- **IK number** (Institutionskennzeichen): the 9-digit number care providers use to bill the
  Pflegekasse. Its last digit is a check digit, verified on entry.
- **One document**, PDF, JPEG or PNG, at most 5 MB: a register extract, the § 45a recognition letter
  or the care contract (Versorgungsvertrag). The file type is checked from its first bytes, not its
  name. Only admins can open it.

An admin compares the document with the entered details and approves or rejects the organisation,
with a reason the organisation sees.

## Verification states

```
pending ──admin approves──▶ verified
   │
   └──admin rejects (reason)──▶ rejected ──organisation corrects and resubmits──▶ pending
```

- **pending:** can sign in, sees its area with an "in review" notice, can edit details and upload a
  new document. Cannot invite staff yet.
- **verified:** can invite staff. Its companions show "Companion at ⟨name⟩ ✓" in search and on
  their profile.
- **rejected:** sees the reason and can resubmit.

Email verification (6-digit code) works exactly as it does for people.

## Data model

Migration `20261130000001_create_organisations.js` (additive only):

**`organisations`** is one account per institution, signed in to by its responsible contact.
- Login: `email` (unique), `password` (bcrypt), `email_verified`, `verification_code`,
  `verification_code_expires_at`, `reset_password_code`, `reset_password_code_expires_at`,
  `is_active`, `last_login_at`.
- Organisation: `name`, `organisation_type`, `register_type`, `register_number`, `register_court`,
  `ik_number`, `website`, `description`, `logo_url`.
- Contact person: `contact_first_name`, `contact_last_name`, `contact_position`, `phone`.
- Address: `address`, `postal_code`, `city`, `country`.
- Review: `verification_status` (`pending` | `verified` | `rejected`), `verification_note`,
  `verified_at`, `verified_by_admin_id`.
- `created_at`, `updated_at`, `deleted_at` (soft delete, like the other account tables).

**`organisation_documents`** holds proof documents. They are kept out of `organisations` so account
queries stay small, and so they can move to object storage (plan week 7) without touching the
account table.
- `organisation_id`, `kind` (`register_extract` | `recognition_letter` | `care_contract` | `other`),
  `file_name`, `mime_type`, `size_bytes`, `sha256`, `content` (MEDIUMBLOB), timestamps.

**`organisation_invitations`** are the organisation's invitations to companions.
- `organisation_id`, `email`, `position`, `token_hash` (SHA-256 of the emailed token; the token itself
  is never stored), `expires_at` (14 days), `accepted_at`, `revoked_at`, timestamps.

**`care_givers`** gets two nullable columns:
- `organisation_id` → `organisations.id`, set to NULL if the organisation is deleted.
- `organisation_position`, e.g. "Alltagsbegleiterin" or "Auszubildende", set by the organisation.

A companion belongs to at most one organisation. Leaving, or being removed, only clears these two
columns. The companion's own account, reviews and conversations stay theirs.

## API (week 3)

All routes return 404 `FEATURE_DISABLED` while the flag is off.

| Who | Route | Purpose |
| --- | --- | --- |
| public | `POST /auth/register` with `role: "organisation"` | sign up (the existing email-uniqueness check also covers organisations) |
| public | `GET /organisation-invitations/:token` | look up an invitation to prefill the companion sign-up |
| organisation | `GET/PUT /organisation/profile` | own details (field whitelist, no mass assignment) |
| organisation | `POST /organisation/documents` | upload proof (base64 JSON, 5 MB after decoding) |
| organisation | `GET /organisation/members` | its companions |
| organisation | `POST /organisation/invitations`, `DELETE /organisation/invitations/:id` | invite or revoke (only when verified, only its own) |
| organisation | `DELETE /organisation/members/:caregiverId` | remove a companion (only its own) |
| companion | `GET /caregiver/organisation-invitations`, `POST …/:id/accept`, `POST …/:id/decline` | answer an invitation sent to their email |
| companion | `POST /caregiver/organisation/leave` | leave |
| admin | `GET /admin/organisations`, `GET /admin/organisations/:id` | review queue and detail |
| admin | `GET /admin/organisations/:id/documents/:docId` | open a proof document |
| admin | `POST /admin/organisations/:id/verify`, `POST /admin/organisations/:id/reject` | decide, with a reason when rejecting |

Login, `getModelByRole`, the role guard (`organisationOnly`), email verification, password reset and
the socket handshake all learn the new role `organisation`.

## Screens

- **Week 4:** the third card on `/registrieren` ("We are an organisation"), followed by its own
  steps: account, organisation details, proof, contact person and address, then confirmation.
  DE, EN and FR, at least 44 px targets, mobile first.
- **Week 5:** the organisation area (`/organisation`: overview, team, invitations, details) and the
  admin review queue, plus the "Companion at ⟨name⟩" line in search and on profiles.

## Not in December

- Organisations requesting companions for their own residents (plan week 49).
- Several logins per organisation.
- Contracts and invoices: the platform is free.
