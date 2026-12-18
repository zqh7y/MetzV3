// Opens a legal page inside the app, from any screen, signed in or out.
import { router } from 'expo-router';

import type { LegalPageId } from './pages';

export function openLegalPage(id: LegalPageId) {
  router.push({ pathname: '/legal/[doc]', params: { doc: id } });
}
