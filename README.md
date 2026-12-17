# TrainTrack – Backend

API REST de **TrainTrack**, un gestor de entrenamiento para gimnasios (Proyecto 3, Ingeniería y Calidad de Software, UTN FRVM). Los profesores planifican rutinas mensuales y los clientes registran cada serie, su peso y su IMC.

- **Stack:** NestJS 12, TypeScript, TypeORM, PostgreSQL, JWT y bcrypt, Vitest y supertest.
- **Demo en la nube:** https://two026-proyecto3-backend-fqga.onrender.com (backend en Render, base en Aiven). El plan gratuito duerme el servicio tras 15 minutos sin uso: la primera petición puede tardar cerca de un minuto.
- **Frontend:** repositorio `2026_Proyecto3_Frontend`, desplegado en https://two026-proyecto3-frontend-6w2p.onrender.com

## Puesta en marcha local

1. Requisitos: Node.js 22 o superior y PostgreSQL 16 (puerto 5432 por defecto).
2. Crear las bases: `CREATE DATABASE gym_db; CREATE DATABASE gym_db_test;`
3. Copiar `.env.example` como `.env` y completar `DB_PASSWORD`, `JWT_SECRET` y `ADMIN_PASSWORD` (y `DB_PORT` si PostgreSQL no usa el 5432).
4. `npm install`
5. `npm run start:dev` (queda en http://localhost:3000).

La cuenta administrativa se crea al iniciar solo si no existe ningún usuario `ADMIN`.

## Variables de entorno

| Variable                                                  | Descripción                                                                                                | Por defecto                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `PORT`                                                    | Puerto HTTP (Render lo define solo)                                                                        | `3000`                                       |
| `DATABASE_URL`                                            | URL completa de PostgreSQL; si está, reemplaza a las `DB_*` y su base manda sobre `DB_NAME`                | –                                            |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión por campos separados                                                                              | `localhost`, `5432`, `postgres`, –, `gym_db` |
| `DB_SSL`                                                  | `true` para servicios gestionados                                                                          | `false`                                      |
| `DB_SSL_CA`                                               | Certificado de la CA (saltos de línea como `\n`)                                                           | –                                            |
| `DB_SSL_REJECT_UNAUTHORIZED`                              | `false` para aceptar el certificado sin CA                                                                 | `true`                                       |
| `DB_POOL_SIZE`                                            | Conexiones del pool (Aiven gratuito admite 20)                                                             | `10`                                         |
| `DB_SYNCHRONIZE`                                          | TypeORM crea y modifica tablas al iniciar. Usar `true` en el primer arranque y luego `false` en producción | `true`                                       |
| `DB_LOGGING`                                              | Registrar las consultas SQL                                                                                | `true`                                       |
| `FRONTEND_URL`                                            | Único origen permitido por CORS, sin barra final                                                           | `http://localhost:5173`                      |
| `JWT_SECRET`, `JWT_EXPIRES_IN`                            | Clave y duración del token                                                                                 | –, `1d`                                      |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`                           | Cuenta administrativa inicial                                                                              | –                                            |
| `UPLOADS_DIR`                                             | Carpeta de archivos multimedia subidos                                                                     | `uploads/`                                   |

Las pruebas de integración ignoran `DATABASE_URL` y usan siempre `gym_db_test`, para no tocar nunca la base de la nube. Nunca se versionan `.env` ni credenciales.

## Endpoints disponibles

| Método | Ruta                                            | Acceso      | HU      |
| ------ | ----------------------------------------------- | ----------- | ------- |
| POST   | `/auth/register`                                | Público     | 13      |
| POST   | `/auth/login`                                   | Público     | 01, 14  |
| GET    | `/auth/me`                                      | Autenticado | –       |
| GET    | `/users/clientes`                               | ADMIN       | –       |
| POST   | `/exercises`                                    | ADMIN       | 02      |
| GET    | `/exercises?grupoMuscular=&tipo=`               | ADMIN       | 03      |
| POST   | `/routines`                                     | ADMIN       | 04 a 10 |
| GET    | `/routines?clienteId=`                          | ADMIN       | 11      |
| GET    | `/routines/me/active`                           | CLIENTE     | 15, 16  |
| POST   | `/workouts/sets`                                | CLIENTE     | 17 a 19 |
| GET    | `/workouts/today`                               | CLIENTE     | 17, 19  |
| GET    | `/workouts/attendance?clienteId=&desde=&hasta=` | ADMIN       | 12      |
| POST   | `/imc`                                          | CLIENTE     | 20, 21  |
| GET    | `/imc/me`                                       | CLIENTE     | 22      |
| GET    | `/workouts/progress`                            | CLIENTE     | 23      |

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

Con PostgreSQL y el backend en marcha (la primera vez, para que existan las tablas), `npm run seed` carga 10 ejercicios y dos clientes con rutina e historial de varias semanas (`ana@gym.com` y `bruno@gym.com`, contraseña `Demo12345`). Si los datos ya existen, no hace nada. Para empezar de cero, borrar la base `gym_db` y reiniciar el backend.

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

| Edad     | Normal desde | Sobrepeso desde | Obesidad desde | Referencia                                    |
| -------- | ------------ | --------------- | -------------- | --------------------------------------------- |
| 2 a 17   | según edad   | según edad      | según edad     | IOTF (Cole), promedio de ambos sexos          |
| 18 a 64  | 18,5         | 25              | 30             | OMS                                           |
| 65 o más | 22           | 28              | 30             | Sociedad Española de Geriatría y Gerontología |

## Objetivos en ejercicios destacados

El peso inicial es el máximo de la primera sesión de la rutina.

- Fuerza: superar el peso inicial en una sesión posterior, con fallo muscular.
- Resistencia: sin bajar del peso inicial, lograr las repeticiones objetivo con fallo técnico (con peso corporal alcanzan las repeticiones).
- Aeróbico: alcanzar el tiempo o las repeticiones objetivo.

## Pruebas

- `npm test` – 46 pruebas unitarias; `npm run test:cov` agrega cobertura.
- `npm run test:e2e` – 52 pruebas de integración (necesitan PostgreSQL y la base `gym_db_test`).
- `npm run lint` y `npm run build` deben terminar sin errores.

## Multimedia de ejercicios

Cada ejercicio puede llevar una imagen, un GIF o un video que explica cómo se hace.

- **Subir archivo:** `POST /exercises/media` (ADMIN, multipart, campo `archivo`). Acepta jpg, png, gif, webp, mp4 y webm de hasta 20 MB. El formato se decide por el contenido del archivo, no por su nombre. Devuelve `mediaUrl`, que se usa al crear el ejercicio. Los archivos se guardan en `uploads/` (o en `UPLOADS_DIR`) y se sirven en `/uploads/...`.
- **Pegar enlace:** `mediaUrl` puede ser un enlace `https` a una imagen o video, o a YouTube.
- **Cambiar o quitar:** `PATCH /exercises/:id/media` con `{ "mediaUrl": "..." }` o `{ "mediaUrl": null }`.
- **Catálogo ampliado:** `npm run seed:ejercicios` agrega 32 ejercicios con su descripción (se puede repetir sin duplicar).

## Despliegue en la nube (Render y Aiven)

Todo en planes gratuitos. La guía paso a paso está en el documento del equipo "Migración a PostgreSQL y despliegue en Render y Aiven".

1. **Base de datos (Aiven):** crear un servicio PostgreSQL gratuito y copiar su _Service URI_. Aiven exige SSL; con la URI alcanza `DB_SSL=true` y `DB_SSL_REJECT_UNAUTHORIZED=false` (o `DB_SSL_CA`). Usar `DB_POOL_SIZE=5`.
2. **Backend (Render, Web Service):** conectar este repositorio. Build: `npm install --include=dev && npm run build`. Start: `npm run start:prod`. Health check: `/`. Variables: `NODE_VERSION=22`, `DATABASE_URL`, `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED`, `DB_POOL_SIZE`, `DB_SYNCHRONIZE=true` (solo el primer arranque, después `false`), `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `FRONTEND_URL` con la URL del frontend.
3. **Datos iniciales:** desde la computadora, con `DATABASE_URL` apuntando a Aiven, `npm run seed` y `npm run seed:ejercicios`.
4. **Frontend:** ver el README del repositorio del frontend.

Limitaciones del plan gratuito: el backend duerme tras 15 minutos sin uso (arranque de cerca de un minuto); el disco de Render es efímero, por lo que los archivos subidos en `uploads/` se pierden al reiniciar y en producción conviene usar enlaces; Aiven puede apagar un servicio inactivo y no hay copias de seguridad automáticas (usar `pg_dump --no-owner --no-privileges` para respaldar o pasar los datos a otra base).

## Migración desde MySQL

El proyecto empezó con MySQL y pasó a PostgreSQL el 15/12/2026. Cambios principales: controlador `pg`; `gruposMusculares` pasó de `SET` a un arreglo de enumerados; el email duplicado se detecta con el código `23505`; el SQL de los scripts usa parámetros `$1` y columnas entre comillas.
