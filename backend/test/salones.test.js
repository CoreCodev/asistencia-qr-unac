import { test } from 'node:test';
import assert from 'node:assert/strict';
import { puedeFijarUbicacion } from '../src/controllers/salones.controller.js';

test('ubicación del aula: exige la clave del profesor salvo en DEMO', () => {
  assert.equal(puedeFijarUbicacion('DEMO', undefined, ''), true);
  assert.equal(puedeFijarUbicacion('A1', 'secreta', 'secreta'), true);
  assert.equal(puedeFijarUbicacion('A1', 'otra', 'secreta'), false);
  assert.equal(puedeFijarUbicacion('A1', undefined, 'secreta'), false);
  assert.equal(puedeFijarUbicacion('A1', '', ''), false); // sin TOKEN_PROFESOR nadie la cambia
});
