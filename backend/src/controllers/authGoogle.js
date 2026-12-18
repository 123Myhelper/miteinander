const { randomBytes } = require('node:crypto');
const models = require('../models');
const { generateToken } = require('../utils/jwt');
const { successResponse, errorResponse, USER_ROLES } = require('../utils/helpers');
const { googleSettings, createGoogleClient, newChallenge, authUrl, seal, open, accountClaims } = require('../utils/googleOidc');

const challengeCookie = 'myhelper_google_state';
const accountCookie = 'myhelper_google_account';
const memberRoles = {
  [USER_ROLES.CARE_GIVER]: () => models.CareGiver,
  [USER_ROLES.CARE_RECIPIENT]: () => models.CareRecipient,
};

function cookies(settings) {
  return { httpOnly: true, secure: settings.secure, sameSite: 'lax', path: '/api/auth/google' };
}

function cookie(req, name) {
  const prefix = name + '=';
  return req.headers.cookie?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length);
}

function allowGoogle(req, res, next) {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
  const settings = googleSettings();
  if (!settings) return errorResponse(res, 'Google sign-in is unavailable', 404, 'GOOGLE_DISABLED');
  res.locals.google = settings;
  return next();
}

function goToLanding(res, suffix = '') {
  return res.redirect(303, res.locals.google.frontendOrigin + '/alltagshilfe/google' + suffix);
}

function googleStart(req, res) {
  const settings = res.locals.google;
  const challenge = newChallenge();
  res.clearCookie(accountCookie, cookies(settings));
  res.cookie(challengeCookie, seal(settings, 'challenge', challenge), { ...cookies(settings), maxAge: 600_000 });
  return res.redirect(303, authUrl(createGoogleClient(settings), challenge));
}

async function googleCallback(req, res) {
  const settings = res.locals.google;
  const challenge = open(settings, 'challenge', cookie(req, challengeCookie));
  res.clearCookie(challengeCookie, cookies(settings));
  if (!challenge || challenge.state !== req.query.state || typeof req.query.code !== 'string') {
    return goToLanding(res, '?status=retry');
  }

  try {
    const client = createGoogleClient(settings);
    const { tokens } = await client.getToken({ code: req.query.code, codeVerifier: challenge.codeVerifier });
    if (!tokens.id_token) return goToLanding(res, '?status=retry');
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: settings.clientId });
    const claims = accountClaims(ticket.getPayload(), challenge.nonce);
    if (!claims) return goToLanding(res, '?status=email');
    res.cookie(accountCookie, seal(settings, 'account', claims), { ...cookies(settings), maxAge: 600_000 });
    return goToLanding(res);
  } catch {
    return goToLanding(res, '?status=retry');
  }
}

function readAccount(req, res) {
  return open(res.locals.google, 'account', cookie(req, accountCookie));
}

async function googleSession(req, res) {
  const claims = readAccount(req, res);
  if (!claims) return errorResponse(res, 'Google session expired', 400, 'GOOGLE_SESSION_EXPIRED');
  try {
    const linked = Boolean(await models.GoogleAccount.findByPk(claims.subject));
    return successResponse(res, { linked, firstName: claims.firstName, lastName: claims.lastName });
  } catch {
    return googleUnavailable(res, 'session');
  }
}

async function existingEmail(email, transaction) {
  for (const Model of [models.Admin, models.Support, models.CareGiver, models.CareRecipient, models.Organisation]) {
    if (await Model.findOne({ where: { email }, attributes: ['id'], paranoid: false, transaction })) return true;
  }
  return false;
}

function googleUnavailable(res, action) {
  console.error(`Google sign-in ${action} failed`);
  return errorResponse(res, 'Google sign-in is temporarily unavailable', 503, 'GOOGLE_UNAVAILABLE');
}

async function googleComplete(req, res) {
  if (req.get('Origin') !== res.locals.google.frontendOrigin || !req.is('application/json')) {
    return errorResponse(res, 'Invalid request origin', 403, 'GOOGLE_ORIGIN');
  }
  const claims = readAccount(req, res);
  if (!claims) return errorResponse(res, 'Google session expired', 400, 'GOOGLE_SESSION_EXPIRED');

  try {
    const result = await models.sequelize.transaction(async transaction => {
      const linked = await models.GoogleAccount.findByPk(claims.subject, { transaction });
      if (linked) return { role: linked.role, user: await memberRoles[linked.role]().findByPk(linked.userId, { transaction }) };
      const { role, terms, firstName: suppliedFirstName, lastName: suppliedLastName } = req.body || {};
      const firstName = claims.firstName || (typeof suppliedFirstName === 'string' ? suppliedFirstName.trim().slice(0, 100) : '');
      const lastName = claims.lastName || (typeof suppliedLastName === 'string' ? suppliedLastName.trim().slice(0, 100) : '');
      if (!Object.hasOwn(memberRoles, role) || terms !== true || !firstName || !lastName) return { error: 'GOOGLE_DETAILS_REQUIRED' };
      if (await existingEmail(claims.email, transaction)) return { error: 'GOOGLE_EXISTING_EMAIL' };
      const user = await memberRoles[role]().create({
        email: claims.email, firstName, lastName, password: randomBytes(32).toString('base64url'),
        emailVerified: true, discoverable: false, subscriptionStatus: 'active', lastLoginAt: new Date(),
      }, { transaction });
      await models.GoogleAccount.create({ subject: claims.subject, role, userId: user.id }, { transaction });
      return { user, role, created: true };
    });

    if (result.error === 'GOOGLE_DETAILS_REQUIRED') return errorResponse(res, 'Account details required', 400, result.error);
    if (result.error === 'GOOGLE_EXISTING_EMAIL') return errorResponse(res, 'Use the existing sign-in method', 409, result.error);
    const { user, role } = result;
    if (!user?.isActive || !user.emailVerified) return errorResponse(res, 'Account unavailable', 403, 'GOOGLE_ACCOUNT_UNAVAILABLE');
    await user.update({ lastLoginAt: new Date() });
    res.clearCookie(accountCookie, cookies(res.locals.google));
    const { id, email, firstName, lastName, profileImageUrl, subscriptionStatus, subscriptionEndsAt } = user;
    return successResponse(res, {
      user: { id, email, firstName, lastName, profileImageUrl },
      role,
      subscriptionStatus,
      subscriptionEndsAt,
      registrationCompleted: result.created === true,
      token: generateToken({ id, email, role }),
    });
  } catch (error) {
    if (error instanceof models.Sequelize.UniqueConstraintError) {
      return errorResponse(res, 'Account already exists, try again', 409, 'GOOGLE_RETRY');
    }
    return googleUnavailable(res, 'completion');
  }
}

module.exports = { allowGoogle, googleStart, googleCallback, googleSession, googleComplete };
