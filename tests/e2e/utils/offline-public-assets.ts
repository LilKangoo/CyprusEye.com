import { createRequire } from 'node:module';
import path from 'node:path';
import type { Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const leafletDirectory = path.dirname(require.resolve('leaflet/dist/leaflet.js'));
const transparentPixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64');

export async function provideOfflinePublicAssets(page: Page) {
  const cors = { 'access-control-allow-origin': '*' };
  await Promise.all([
    page.route('https://daoohnbnnowmmcizgvrq.supabase.co/storage/v1/object/public/poi-photos/**', route =>
      route.request().resourceType() === 'image'
        ? route.fulfill({ contentType: 'image/png', body: transparentPixel, headers: cors })
        : route.fallback()),

    page.route(/^https:\/\/unpkg\.com\/leaflet@1\.9\.4\/dist\/(?:leaflet\.(?:js|css)|images\/[a-z0-9@-]+\.png)$/, route => {
      const file = new URL(route.request().url()).pathname.split('/dist/')[1];
      return route.fulfill({ path: path.join(leafletDirectory, file), headers: cors });
    }),
    page.route(/^https:\/\/fonts\.googleapis\.com\/css2(?:\?|$)/, route => route.fulfill({ contentType: 'text/css', body: '' })),
    page.route(/^https:\/\/www\.googletagmanager\.com\/gtag\/js(?:\?|$)/, route => route.fulfill({ contentType: 'application/javascript', body: '' })),
    page.route(/^https:\/\/(?:[a-z]\.)?tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/, route => route.fulfill({ contentType: 'image/png', body: transparentPixel, headers: cors })),
    page.route(/^https:\/\/services\.arcgisonline\.com\/ArcGIS\/rest\/services\/[^?]+\/MapServer\/tile\/\d+\/\d+\/\d+$/, route => route.fulfill({ contentType: 'image/png', body: transparentPixel, headers: cors })),
  ]);
}
