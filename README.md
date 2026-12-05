# Asistencia QR - UNAC

Sistema de asistencia con QR para la UNAC, Facultad de Ingeniería de Sistemas e Informática (FIIS). Desarrollado con Ember.js + Node.js/Express.

## Demo

**Demo en vivo:** https://asistencia-qr-unac.onrender.com (la primera visita puede tardar ~1 minuto: el servidor gratuito se duerme cuando no se usa)

1. Abre la demo en la computadora (`/?salon=DEMO`): es la pantalla del aula `DEMO` (con clase todo el día, todos los días). Acepta el permiso de ubicación: esa posición queda guardada como la ubicación del aula.
   La demo es compartida: si otra persona abre la pantalla de `DEMO` en otro lugar, la ubicación del aula pasa a ser la suya. En las aulas reales solo el profesor puede fijarla, abriendo la pantalla con `?salon=ID&token=CLAVE` (la clave es la variable `TOKEN_PROFESOR` del servidor).
2. Escanea el QR con el celular (o abre `/alumno?salon=DEMO`), acepta el permiso de ubicación y marca asistencia con el código **`20260000`**.
3. En unos segundos la asistencia aparece en la pantalla del aula. Si marcas lejos del aula (o sin permitir la ubicación), queda registrada como rechazada con el motivo.

> La demo guarda los datos en memoria: se reinician cada vez que el servidor se reinicia o se duerme (plan gratuito).

![Pantalla del aula con asistencias en vivo](docs/pantalla-profesor.png)

| Alumno en el aula | Alumno lejos del aula |
|---|---|
| ![Asistencia registrada](docs/alumno-ok.png) | ![Asistencia rechazada por distancia](docs/alumno-rechazado.png) |

## Características

- **QR fijo por salón** — Cada aula tiene un código QR único que los alumnos escanean al entrar
- **Validación automática** — Verifica horario (hora de Lima), matrícula y ubicación (GPS) del alumno
- **Ubicación por GPS** — Al abrir la pantalla del aula, el navegador del profesor guarda su posición como la del aula. El alumno envía la suya al marcar y se rechaza si está a más de 100 m (más una holgura por la precisión del GPS, con tope de 300 m) o si no comparte su ubicación. Si el aula aún no tiene ubicación, no se verifica y se avisa
- **Asistencias en vivo** — La pantalla del salón se actualiza cada 5 segundos
- **Programación horaria real** — Incluye la programación oficial 2026B (22 aulas, 58 cursos, 165 horarios)
- **API REST** — Backend con Node.js + Express, listo para conectar a PostgreSQL

## Vistas

| Ruta | Usuario | Descripción |
|------|---------|-------------|
| `/` | Profesor | QR del aula + cursos + asistencias en vivo (polling cada 5s) |
| `/alumno?salon=ID` | Alumno | Formulario para marcar asistencia con su código |

## Estructura del proyecto

```
AsistenciaQR/
├── frontend/          # App Ember.js + Vite
│   └── app/
│       ├── components/
│       │   ├── pantalla-qr.gjs      # Vista del salón (QR + cursos)
│       │   ├── asistencias-vivo.gjs  # Componente de polling
│       │   └── alumno-form.gjs       # Formulario del alumno
│       ├── routes/
│       │   ├── index.js             # Ruta del salón
│       │   └── alumno.js            # Ruta del alumno
│       └── styles/
│           └── app.css              # Estilos globales
├── backend/           # API Node.js + Express
│   ├── src/
│   │   ├── controllers/  # Controladores de API
│   │   ├── services/     # Lógica de negocio
│   │   ├── repositories/ # Acceso a datos (memoria/Postgres)
│   │   └── routes/       # Definición de rutas
│   └── scripts/
│       └── seed-horario-2026b.json  # Programación horaria oficial
└── docs/              # Documentación del proyecto
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/health` | Estado del servidor |
| GET | `/api/salones` | Lista de aulas |
| GET | `/api/salones/:id` | Detalle del aula con cursos |
| GET | `/api/salones/:id/asistencias` | Asistencias del día |
| POST | `/api/salones/:id/ubicacion` | Guardar la ubicación del aula (`{ lat, lng, precision }`) |
| POST | `/api/asistencias` | Registrar asistencia (`{ salonId, cursoId, codigoAlumno, ubicacion }`) |
| GET | `/api/reporte?curso_id=ID` | Reporte por curso |

## Cómo ejecutar

### Requisitos

- Node.js 20.19+ (o 22.12+)
- npm

### Backend

```bash
cd backend
npm install
SEED_PATH=./scripts/seed-horario-2026b.json npm start
# API disponible en http://localhost:3000
npm test   # pruebas de distancia, ubicación y horario
```

### Frontend

```bash
cd frontend
npm install
npm start
# Vite muestra la URL local y la de la red (necesaria para el QR)
```

### Todo en un solo servidor (como en producción)

```bash
cd frontend && npm ci && npm run build
cd ../backend && npm ci
SEED_PATH=./scripts/seed-horario-2026b.json npm start
# App y API en http://localhost:3000
```

El navegador solo entrega la ubicación en HTTPS o en `localhost`: por la IP de la red (http) la ubicación no está disponible y el aula queda sin verificar GPS.

### Probar el flujo

1. Abre la pantalla del salón con la IP de red (la URL "Network" que muestra Vite)
2. Selecciona un aula (ej. `FIIS1T01`)
3. Escanea el QR con tu celular o abre `/alumno?salon=FIIS1T01` en esa misma dirección
4. Elige tu curso y escribe tu código de alumno (ej. `20260001`)
5. La pantalla del salón se actualiza automáticamente

## Próximos pasos

- [ ] Conectar PostgreSQL para persistencia real
- [ ] Dashboard del profesor con estadísticas
- [ ] Asistente IA integrado
- [ ] Mejorar diseño UI/UX
- [ ] Notificaciones en tiempo real (WebSocket)
- [ ] PWA para funcionar offline
