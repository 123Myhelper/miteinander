const configuredPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';

export const registrationPixelId = /^\d+$/.test(configuredPixelId) ? configuredPixelId : null;
export const registrationPixelEnabled = registrationPixelId !== null;

export const REGISTRATION_PIXEL_PATH = '/tracking/registration';
export const REGISTRATION_PIXEL_READY = 'myhelper:registration-pixel-ready';
export const TRACK_REGISTRATION = 'myhelper:track-registration';
