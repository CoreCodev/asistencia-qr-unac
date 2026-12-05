const MENSAJES = {
  1: 'Permiso de ubicación denegado. Actívalo en los ajustes del navegador y vuelve a intentarlo.',
  2: 'No se pudo determinar tu ubicación. Activa el GPS del dispositivo.',
  3: 'La ubicación tardó demasiado. Inténtalo de nuevo.',
};

// Pide la posición del dispositivo: { lat, lng, precision (m) }.
// Falla con un mensaje en español listo para mostrar.
export function obtenerUbicacion() {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(
        new Error(
          'Este navegador no permite obtener la ubicación (se necesita HTTPS).',
        ),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          lat: coords.latitude,
          lng: coords.longitude,
          precision: coords.accuracy,
        }),
      (e) =>
        reject(
          new Error(MENSAJES[e.code] ?? 'No se pudo obtener tu ubicación.'),
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}
