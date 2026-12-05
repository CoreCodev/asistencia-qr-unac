import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  distanciaMetros,
  horarioVigente,
  validarAsistencia,
  HOLGURA_MAX_METROS,
} from '../src/services/validacion.service.js';

const salon = { latitud: -12.0464, longitud: -77.0428, precision: 0 };
// ~0.001° de latitud ≈ 111 m
const aMetrosNorte = (m, precision = 0) => ({ lat: salon.latitud + m / 111195, lng: salon.longitud, precision });
const base = { horario: { id: 'H1' }, matriculado: true, umbralMetros: 100 };

test('distanciaMetros: haversine conocido', () => {
  assert.equal(distanciaMetros({ lat: 0, lng: 0 }, { lat: 0, lng: 0 }), 0);
  // 1° de latitud ≈ 111.195 km con R = 6371 km
  assert.ok(Math.abs(distanciaMetros({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111195) < 1);
  // Lima → Huancayo ≈ 200 km en línea recta
  const d = distanciaMetros({ lat: -12.0464, lng: -77.0428 }, { lat: -12.0651, lng: -75.2049 });
  assert.ok(d > 195000 && d < 205000, `d=${d}`);
});

test('ubicación: acepta dentro del radio', () => {
  const r = validarAsistencia({ ...base, salon, ubicacion: aMetrosNorte(50) });
  assert.equal(r.valida, true);
  assert.deepEqual(r.motivos, []);
});

test('ubicación: rechaza fuera del radio', () => {
  const r = validarAsistencia({ ...base, salon, ubicacion: aMetrosNorte(500) });
  assert.equal(r.valida, false);
  assert.match(r.motivos[0], /~500 m del salón \(máximo 100 m\)/);
});

test('ubicación: la precisión reportada da holgura, con tope', () => {
  assert.equal(validarAsistencia({ ...base, salon, ubicacion: aMetrosNorte(150, 80) }).valida, true);
  const lejos = aMetrosNorte(100 + HOLGURA_MAX_METROS + 50, 5000);
  const r = validarAsistencia({ ...base, salon, ubicacion: lejos });
  assert.equal(r.valida, false);
  assert.match(r.motivos[0], new RegExp(`máximo ${100 + HOLGURA_MAX_METROS} m`));
});

test('ubicación: el aula con ubicación exige la del alumno', () => {
  for (const ubicacion of [null, {}, { lat: 'x', lng: 1 }, { lat: 200, lng: 0 }]) {
    const r = validarAsistencia({ ...base, salon, ubicacion });
    assert.equal(r.valida, false);
    assert.match(r.motivos[0], /No se recibió tu ubicación/);
  }
});

test('ubicación: aula sin ubicación no bloquea y avisa', () => {
  const r = validarAsistencia({ ...base, salon: { id: 'X' }, ubicacion: null });
  assert.equal(r.valida, true);
  assert.match(r.advertencias[0], /no tiene ubicación registrada/);
});

test('horarioVigente usa la hora de Lima, no la del servidor', () => {
  const horarios = [{ id: 'LUN8', diaSemana: 1, horaInicio: '08:00', horaFin: '10:00' }];
  // Lunes 2026-12-07 08:30 en Lima = 13:30 UTC
  assert.equal(horarioVigente(horarios, new Date('2026-12-07T13:30:00Z'))?.id, 'LUN8');
  // 08:30 UTC es 03:30 en Lima: fuera de horario
  assert.equal(horarioVigente(horarios, new Date('2026-12-07T08:30:00Z')), null);
  // Martes 02:00 UTC sigue siendo lunes 21:00 en Lima
  const noche = [{ id: 'LUN21', diaSemana: 1, horaInicio: '20:00', horaFin: '22:00' }];
  assert.equal(horarioVigente(noche, new Date('2026-12-08T02:00:00Z'))?.id, 'LUN21');
});

test('horarioVigente: medianoche en Lima es 00:00, no 24:00', () => {
  const horarios = [{ id: 'MAR0', diaSemana: 2, horaInicio: '00:00', horaFin: '00:30' }];
  assert.equal(horarioVigente(horarios, new Date('2026-12-08T05:10:00Z'))?.id, 'MAR0');
});
