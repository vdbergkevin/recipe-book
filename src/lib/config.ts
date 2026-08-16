import { env } from '$env/dynamic/public';

export const appName = env.PUBLIC_APP_NAME?.trim() || 'Antojo a la mano';
