import { Platform } from 'react-native';

export const APP_NAME = 'Nook';

/** The installable web app (home-screen build) starts empty; the demo build has sample books. */
export const WEB_APP = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO === '0';
export const DEMO = Platform.OS === 'web' && process.env.EXPO_PUBLIC_DEMO !== '0';

export const HEADLINE = 'Every book you’ve read, on one shelf.';
export const SUBHEAD = 'Log what you read, rate it, set a yearly goal, and see your year in books.';
