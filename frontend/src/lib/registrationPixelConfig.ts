const configuredPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';

export const registrationPixelId = /^\d+$/.test(configuredPixelId) ? configuredPixelId : null;
export const registrationPixelEnabled = registrationPixelId !== null;
export const registrationConversionsApiEnabled = process.env.NEXT_PUBLIC_META_CAPI_ENABLED === 'true';
export const registrationMarketingEnabled = registrationPixelEnabled || registrationConversionsApiEnabled;
export const REGISTRATION_EVENT_ID_PATTERN = '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

export const REGISTRATION_PIXEL_PATH = '/tracking/registration';
export const REGISTRATION_PIXEL_READY = 'myhelper:registration-pixel-ready';
export const TRACK_REGISTRATION = 'myhelper:track-registration';
