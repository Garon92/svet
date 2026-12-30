// Přiblížení glóbu po návratu ze hry: nové místo i místo přistání zůstanou vidět a značka se ukáže.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { zoomNavratu, ZOOM_PRISTANI } from '../assets/pristani.js';

const SIRKY = [0, 50.1, -33.9, 69.6, -84];
const pixelu = (metru, sirka, zoom) => metru * 512 * 2 ** zoom / (40075016.686 * Math.cos(sirka * Math.PI / 180));

test('Kdo se nehnul z místa, najde glóbus přiblížený jako předtím', () => {
  for (const sirka of SIRKY) for (const zoom of [12.4, 14, 18.65, 20]) assert.equal(zoomNavratu(zoom, 0, sirka, 800), zoom);
});

test('Po krátké cestě se přiblížení nemění, dokud jsou obě místa ve výřezu', () => {
  assert.equal(zoomNavratu(14, 500, 50.1, 800), 14);
  assert.equal(zoomNavratu(16, 150, 50.1, 800), 16);
});

test('Po delší cestě se glóbus oddálí právě tak, aby bylo vidět i místo přistání', () => {
  for (const sirka of SIRKY.slice(0, 4)) for (const strana of [390, 800]) for (const metru of [200, 600]) {
    const zoom = zoomNavratu(19, metru, sirka, strana);
    assert.ok(zoom < 19 && zoom > ZOOM_PRISTANI);
    assert.ok(Math.abs(pixelu(metru, sirka, zoom) - strana / 3) < .01);
  }
});

test('Značka přistání je po návratu vidět vždy, i z pohledu na celou Zemi', () => {
  for (const sirka of SIRKY) for (const zoom of [1.4, 8.5, 12, 19]) for (const metru of [0, 40, 6000, 9e6]) {
    const po = zoomNavratu(zoom, metru, sirka, 390);
    assert.ok(po > ZOOM_PRISTANI && po <= Math.max(zoom, ZOOM_PRISTANI + .02));
  }
});

test('Pól se ukáže na celém glóbu, podrobná mapa tam nesahá', () => {
  assert.equal(zoomNavratu(13, 600, 89.9, 800), 1.5);
  assert.equal(zoomNavratu(2, 0, -90, 800), 1.5);
});

test('Bez internetu se mapa nepřiblíží tam, kde na ní nejsou jména, ale zblízka neodskočí', () => {
  assert.equal(zoomNavratu(2, 9e6, -22.9, 800, false), 5);
  assert.equal(zoomNavratu(14, 300, 50.1, 800, false), 14);
});
