import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRepository } from '../src/repositories/memory.repository.js';
import { createAsistenciaService } from '../src/services/asistencia.service.js';

test('asistenciasHoy corta el día a medianoche de Lima', async () => {
  const repo = createMemoryRepository({ salones: [{ id: 'A1', nombre: 'Aula' }] });
  const service = createAsistenciaService(repo);
  await repo.guardarAsistencia({ salonId: 'A1', fechaHora: '2026-12-07T04:59:00.000Z' }); // domingo 23:59 Lima
  await repo.guardarAsistencia({ salonId: 'A1', fechaHora: '2026-12-07T14:00:00.000Z' }); // lunes 09:00 Lima
  // Lunes 20:00 en Lima = martes 01:00 UTC: "hoy" sigue siendo lunes
  const filas = await service.asistenciasHoy('A1', new Date('2026-12-08T01:00:00Z'));
  assert.deepEqual(filas.map((f) => f.fechaHora), ['2026-12-07T14:00:00.000Z']);
});

test('guardarUbicacion valida y guarda la ubicación del aula', async () => {
  const service = createAsistenciaService(createMemoryRepository({ salones: [{ id: 'A1', nombre: 'Aula' }] }));
  await assert.rejects(service.guardarUbicacion('A1', { lat: 'x', lng: 0 }), { status: 400 });
  await assert.rejects(service.guardarUbicacion('NO', { lat: 1, lng: 2 }), { status: 404 });
  const salon = await service.guardarUbicacion('A1', { lat: -12.06, lng: -77.08, precision: 20 });
  assert.deepEqual(salon, { id: 'A1', nombre: 'Aula', latitud: -12.06, longitud: -77.08, precision: 20 });
});
