import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ_REPO = resolve(import.meta.dirname, '../../..');
const APPS = ['menu', 'operacion', 'admin', 'plataforma'] as const;

type MapaDirectivas = Map<string, string[]>;

function parsearCsp(valor: string): MapaDirectivas {
  const directivas: MapaDirectivas = new Map();
  for (const segmento of valor.split(';')) {
    const limpio = segmento.trim();
    if (!limpio) continue;
    const partes = limpio.split(/\s+/);
    const nombre = partes[0].toLowerCase();
    const valores = partes.slice(1).map((token) => token.toLowerCase());
    directivas.set(nombre, valores);
  }
  return directivas;
}

function leerIndexHtml(app: (typeof APPS)[number]): Document {
  const ruta = resolve(RAIZ_REPO, 'apps', app, 'index.html');
  expect(existsSync(ruta), `Falta apps/${app}/index.html`).toBe(true);
  const html = readFileSync(ruta, 'utf8');
  return new DOMParser().parseFromString(html, 'text/html');
}

function obtenerMetasCsp(doc: Document): HTMLMetaElement[] {
  return Array.from(doc.querySelectorAll('meta[http-equiv]')).filter(
    (meta) => meta.getAttribute('http-equiv')?.trim().toLowerCase() === 'content-security-policy',
  ) as HTMLMetaElement[];
}

describe('Política de seguridad de contenido (CSP) y scripts en línea', () => {
  for (const app of APPS) {
    describe(`apps/${app}/index.html`, () => {
      it('declara una meta Content-Security-Policy sin unsafe-inline en scripts', () => {
        const doc = leerIndexHtml(app);
        const metas = obtenerMetasCsp(doc);

        expect(metas.length, `apps/${app}/index.html debe incluir una meta CSP`).toBe(1);

        const contenido = metas[0].getAttribute('content')?.trim() ?? '';
        expect(contenido.length, `La meta CSP de apps/${app}/index.html no puede estar vacía`).toBeGreaterThan(0);

        const directivas = parsearCsp(contenido);

        expect(directivas.has('default-src'), `apps/${app}: falta default-src`).toBe(true);
        expect(directivas.has('script-src'), `apps/${app}: falta script-src`).toBe(true);

        const scriptSrc = directivas.get('script-src') ?? [];
        expect(scriptSrc, `apps/${app}: script-src debe incluir 'self'`).toContain("'self'");

        for (const nombre of ['default-src', 'script-src', 'script-src-elem', 'script-src-attr']) {
          const valores = directivas.get(nombre) ?? [];
          expect(
            valores,
            `apps/${app}: ${nombre} no puede permitir 'unsafe-inline'`,
          ).not.toContain("'unsafe-inline'");
          expect(
            valores,
            `apps/${app}: ${nombre} no puede permitir 'unsafe-eval'`,
          ).not.toContain("'unsafe-eval'");
        }
      });

      it('no contiene scripts en línea ni manejadores de eventos en línea', () => {
        const doc = leerIndexHtml(app);
        const scripts = Array.from(doc.querySelectorAll('script'));

        for (const script of scripts) {
          const src = script.getAttribute('src')?.trim() ?? '';
          expect(src.length, `apps/${app}: todo <script> debe usar src externo`).toBeGreaterThan(0);
          expect(
            /^(?:javascript|data):/i.test(src),
            `apps/${app}: <script src="${src}"> no puede usar esquemas javascript: ni data:`,
          ).toBe(false);
          expect(
            /^https?:\/\//i.test(src),
            `apps/${app}: <script src="${src}"> debe ser del mismo origen`,
          ).toBe(false);
          expect(
            script.textContent?.trim() ?? '',
            `apps/${app}: <script> no puede tener contenido en línea`,
          ).toBe('');
        }

        const elementos = Array.from(doc.querySelectorAll('*'));
        for (const elemento of elementos) {
          for (const atributo of Array.from(elemento.attributes)) {
            expect(
              /^on/i.test(atributo.name),
              `apps/${app}: <${elemento.tagName.toLowerCase()}> no puede usar el atributo ${atributo.name}`,
            ).toBe(false);
          }
        }
      });
    });
  }
});
