import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const hash = (t) => createHash('sha256').update(String(t)).digest();

// Sin esto, un alumno podría mover el aula a donde está él y saltarse el GPS.
export function puedeFijarUbicacion(salonId, token, tokenProfesor = env.tokenProfesor) {
  if (salonId === 'DEMO') return true;
  return Boolean(tokenProfesor) && timingSafeEqual(hash(token ?? ''), hash(tokenProfesor));
}

export function createSalonesController(service) {
  return {
    async listar(_req, res, next) {
      try {
        return res.json(await service.salones());
      } catch (e) {
        return next(e);
      }
    },

    async obtener(req, res, next) {
      try {
        const resultado = await service.salonDetalle(req.params.id);
        if (!resultado) return res.status(404).json({ error: 'Salón no encontrado' });
        return res.json(resultado);
      } catch (e) {
        return next(e);
      }
    },

    async asistencias(req, res, next) {
      try {
        return res.json(await service.asistenciasHoy(req.params.id));
      } catch (e) {
        return next(e);
      }
    },

    async ubicacion(req, res, next) {
      try {
        if (!puedeFijarUbicacion(req.params.id, req.get('x-token-profesor'))) {
          return res.status(403).json({ error: 'Falta la clave del profesor (?token=) para fijar la ubicación del aula' });
        }
        return res.json(await service.guardarUbicacion(req.params.id, req.body ?? {}));
      } catch (e) {
        return next(e);
      }
    },
  };
}
