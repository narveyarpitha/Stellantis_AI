
import { test, expect } from '@playwright/test';
import { loginTestData } from './data/loginTestData.js';
import { AccessPage } from './pages/AccessPage.js';

const redirectTests = [
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/caballaje-rendimiento-trabajo',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/caballaje-rendimiento-trabajo/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/caballaje-rendimiento-trabajo.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/cuanta-potencia-necesita-un-vehiculo-de-trabajo',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/cuanta-potencia-necesita-un-vehiculo-de-trabajo/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/cuanta-potencia-necesita-un-vehiculo-de-trabajo.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-sport/cuidado-del-chasis-de-tu-ram',
      'https://www-preview.ram.com/mx/blog/ram-sport/cuidado-del-chasis-de-tu-ram/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-sport/cuidado-del-chasis-de-tu-ram.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-sport/bolsas-de-aire-para-suspension-control-confort-seguridad',
      'https://www-preview.ram.com/mx/blog/ram-sport/bolsas-de-aire-para-suspension-control-confort-seguridad/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-sport/bolsas-de-aire-para-suspension-control-confort-seguridad.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/que-pasa-si-danas-la-transmision-de-tu-ram',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/que-pasa-si-danas-la-transmision-de-tu-ram/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/que-pasa-si-danas-la-transmision-de-tu-ram.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/refacciones-ram-rendimiento-duradero',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/refacciones-ram-rendimiento-duradero/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/refacciones-ram-rendimiento-duradero.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/noticias/radiador-del-motor-ram-partes-y-cuidados.html',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/noticias/radiador-del-motor-ram-partes-y-cuidados.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/humo-blanco-en-tu-ram-como-actuar',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/humo-blanco-en-tu-ram-como-actuar/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/humo-blanco-en-tu-ram-como-actuar.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/baches-en-carretera-y-como-enfrentarlos',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/baches-en-carretera-y-como-enfrentarlos/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/baches-en-carretera-y-como-enfrentarlos.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/como-elegir-el-motor-ideal-para-trabajar',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/como-elegir-el-motor-ideal-para-trabajar/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/como-elegir-el-motor-ideal-para-trabajar.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/eficiencia-motor-4-cilindros-condiciones-extremas',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/eficiencia-motor-4-cilindros-condiciones-extremas/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/eficiencia-motor-4-cilindros-condiciones-extremas.html',
  },
  {
    sources: [
      'https://www-preview.ram.com/mx/blog/ram-trabajo/ram-marca-destacada-en-el-camino',
      'https://www-preview.ram.com/mx/blog/ram-trabajo/ram-marca-destacada-en-el-camino/',
    ],
    target:
      'https://www-preview.ram.com/mx/blog/ram-trabajo/ram-marca-destacada-en-el-camino.html',
  },
];



// Test redirects for each brand
for (const brandData of loginTestData) {
  test.describe(`${brandData.name} - Blog Redirects`, () => {
    let accessPage;

    test.beforeEach(async ({ page }) => {
      accessPage = new AccessPage(page);
      
      // Login with brand credentials
      await page.goto(brandData.url);
      await page.waitForLoadState('networkidle');
      
      // Perform login using AccessPage
      await accessPage.login(brandData.name, brandData.password);
      await page.waitForLoadState('networkidle');
    });

    // Test redirects after authentication
    for (const { sources, target } of redirectTests) {
      for (const source of sources) {
        test(`[${brandData.name}] Redirect: ${source} → .html`, async ({ page }) => {
          const response = await page.goto(source, {
            waitUntil: 'domcontentloaded',
          });

          // Status is OK after redirects
          expect(response.status()).toBeGreaterThanOrEqual(200);

          // Final URL must match canonical .html
          expect(page.url()).toBe(target);

          // Ensure a redirect occurred when source !== target
          if (source !== target) {
            expect(response.request().redirectedFrom()).not.toBeNull();
          }
        });
      }
    }
  });
}

