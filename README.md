# Backend – Gestor de entrenamiento (Proyecto 3)

API en NestJS + TypeORM + MySQL.

## Puesta en marcha

1. Requisitos: Node.js 22 o superior y MySQL en el puerto 3310.
2. Crear las bases: `CREATE DATABASE gym_db; CREATE DATABASE gym_db_test;`
3. Copiar `.env.example` como `.env` y completar la clave de MySQL, `JWT_SECRET` y `ADMIN_PASSWORD`.
4. `npm install`
5. `npm run start:dev` (queda en http://localhost:3000).

La cuenta administrativa se crea al iniciar solo si no existe ningún usuario `ADMIN`.

## Endpoints disponibles

| Método | Ruta | Acceso | HU |
| --- | --- | --- | --- |
| POST | `/auth/register` | Público | 13 |
| POST | `/auth/login` | Público | 01, 14 |
| GET | `/auth/me` | Autenticado | – |
| GET | `/users/clientes` | ADMIN | – |
| POST | `/exercises` | ADMIN | 02 |
| GET | `/exercises?grupoMuscular=&tipo=` | ADMIN | 03 |
| POST | `/routines` | ADMIN | 04 a 10 |
| GET | `/routines?clienteId=` | ADMIN | 11 |
| GET | `/routines/me/active` | CLIENTE | 15, 16 |
| POST | `/workouts/sets` | CLIENTE | 17 a 19 |
| GET | `/workouts/today` | CLIENTE | 17, 19 |
| GET | `/workouts/attendance?clienteId=&desde=&hasta=` | ADMIN | 12 |
| POST | `/imc` | CLIENTE | 20, 21 |
| GET | `/imc/me` | CLIENTE | 22 |
| GET | `/workouts/progress` | CLIENTE | 23 |

Las rutas privadas usan el encabezado `Authorization: Bearer <token>`.
Toda ruta nueva exige token salvo que se marque con `@Public()`; para limitar por rol se usa `@Roles(...)`.

## Reglas de las rutinas

- Vigencia mensual: la fecha de fin va de 28 a 31 días después del inicio.
- De 2 a 5 días; cada día admite uno o más grupos musculares, sin repetirlos en la semana.
- Exactamente 2 ejercicios destacados por día.
- Los ejercicios de fuerza deben ser de un grupo del día; los aeróbicos van en cualquiera.
- Fuerza: el descanso sale de la intensidad (180, 120 o 60 s). Aeróbico: descanso manual.
- Al crear una rutina, las anteriores del cliente quedan inactivas.

## Datos de ejemplo

Con MySQL y el backend en marcha, `npm run seed` carga 10 ejercicios y dos clientes con rutina e historial de varias semanas (`ana@gym.com` y `bruno@gym.com`, contraseña `Demo12345`). Si los datos ya existen, no hace nada. Para empezar de cero, borrar la base `gym_db` y reiniciar el backend.

## Reglas del entrenamiento

- El cliente solo registra series de su rutina activa y dentro de su vigencia.
- La primera serie del día crea la sesión y confirma la asistencia.
- Volver a enviar la misma serie el mismo día la corrige; no se duplica.
- No se admiten más series que las planificadas.
- Fuerza: peso (0 si es con peso corporal) y repeticiones. Aeróbico: tiempo o repeticiones.
- La fecha de la sesión es la del reloj del servidor.

## IMC

- IMC = peso / estatura², con 2 decimales. Una medición por día: reenviarla la corrige.
- Clasificación según la edad al registrar:

| Edad | Normal desde | Sobrepeso desde | Obesidad desde | Referencia |
| --- | --- | --- | --- | --- |
| 2 a 17 | según edad | según edad | según edad | IOTF (Cole), promedio de ambos sexos |
| 18 a 64 | 18,5 | 25 | 30 | OMS |
| 65 o más | 22 | 28 | 30 | Sociedad Española de Geriatría y Gerontología |

## Objetivos en ejercicios destacados

El peso inicial es el máximo de la primera sesión de la rutina.

- Fuerza: superar el peso inicial en una sesión posterior, con fallo muscular.
- Resistencia: sin bajar del peso inicial, lograr las repeticiones objetivo con fallo técnico (con peso corporal alcanzan las repeticiones).
- Aeróbico: alcanzar el tiempo o las repeticiones objetivo.

## Pruebas

- `npm test` – unitarias
- `npm run test:e2e` – de integración (necesitan MySQL y la base `gym_db_test`)

## Multimedia de ejercicios

Cada ejercicio puede llevar una imagen, un GIF o un video que explica cómo se hace.

- **Subir archivo:** `POST /exercises/media` (ADMIN, multipart, campo `archivo`). Acepta jpg, png, gif, webp, mp4 y webm de hasta 20 MB. El formato se decide por el contenido del archivo, no por su nombre. Devuelve `mediaUrl`, que se usa al crear el ejercicio. Los archivos se guardan en `uploads/` (o en `UPLOADS_DIR`) y se sirven en `/uploads/...`.
- **Pegar enlace:** `mediaUrl` puede ser un enlace `https` a una imagen o video, o a YouTube.
- **Cambiar o quitar:** `PATCH /exercises/:id/media` con `{ "mediaUrl": "..." }` o `{ "mediaUrl": null }`.
- **Catálogo ampliado:** `npm run seed:ejercicios` agrega unos 30 ejercicios con su descripción (se puede repetir sin duplicar).
