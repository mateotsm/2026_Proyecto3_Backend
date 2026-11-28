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

Las rutas privadas usan el encabezado `Authorization: Bearer <token>`.
Toda ruta nueva exige token salvo que se marque con `@Public()`; para limitar por rol se usa `@Roles(...)`.

## Pruebas

- `npm test` – unitarias
- `npm run test:e2e` – de integración (necesitan MySQL y la base `gym_db_test`)
