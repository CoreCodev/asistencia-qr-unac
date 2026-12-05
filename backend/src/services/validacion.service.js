// Validaciones de la propuesta: horario + matrícula + ubicación por GPS.
// La ubicación solo se exige si el aula tiene una registrada (la guarda la
// pantalla del profesor al abrirse).
// Horario: { diaSemana: 0-6 (0=domingo), horaInicio/horaFin: 'HH:MM' }, hora de Lima.

// Tope de la holgura por imprecisión del GPS, para que una precisión inflada
// no anule la validación.
export const HOLGURA_MAX_METROS = 300;

const DIAS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FORMATO_LIMA = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Lima',
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Día, minuto del día y fecha (YYYY-MM-DD) en Lima, sin depender del TZ del servidor.
export function horaLima(ahora = new Date()) {
  const p = Object.fromEntries(FORMATO_LIMA.formatToParts(ahora).map((x) => [x.type, x.value]));
  return {
    dia: DIAS_EN.indexOf(p.weekday),
    min: Number(p.hour) * 60 + Number(p.minute),
    fecha: `${p.year}-${p.month}-${p.day}`,
  };
}

export function aMinutos(hora) {
  const [h, m] = String(hora).split(':').map(Number);
  return h * 60 + m;
}

export function horarioVigente(horarios, ahora = new Date()) {
  const { dia, min } = horaLima(ahora);
  return (
    horarios.find(
      (h) => h.diaSemana === dia && min >= aMinutos(h.horaInicio) && min <= aMinutos(h.horaFin),
    ) ?? null
  );
}

export function distanciaMetros(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function ubicacionValida(u) {
  return (
    Number.isFinite(u?.lat) &&
    Number.isFinite(u?.lng) &&
    Math.abs(u.lat) <= 90 &&
    Math.abs(u.lng) <= 180
  );
}

const metros = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

export function validarAsistencia({ horario, matriculado, salon, ubicacion, umbralMetros }) {
  const motivos = [];
  const advertencias = [];

  if (!horario) motivos.push('Fuera del horario de clase');
  if (!matriculado) motivos.push('El alumno no está matriculado en el curso');

  if (salon?.latitud == null || salon?.longitud == null) {
    advertencias.push('El aula no tiene ubicación registrada: no se verificó el GPS');
  } else if (!ubicacionValida(ubicacion)) {
    motivos.push('No se recibió tu ubicación: activa el GPS y permite el acceso a la ubicación');
  } else {
    const d = distanciaMetros(ubicacion, { lat: salon.latitud, lng: salon.longitud });
    // La holgura suma la imprecisión reportada del alumno y del aula.
    const holgura = Math.min(metros(ubicacion.precision) + metros(salon.precision), HOLGURA_MAX_METROS);
    const limite = umbralMetros + holgura;
    if (d > limite) {
      motivos.push(`Estás a ~${Math.round(d)} m del salón (máximo ${Math.round(limite)} m)`);
    }
  }

  return { valida: motivos.length === 0, motivos, advertencias };
}
