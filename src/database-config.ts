/** Datos de conexión a PostgreSQL, ya sea por partes o por una única `DATABASE_URL`. */
export interface DatabaseConnection {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl?: { rejectUnauthorized: boolean; ca?: string };
}

type Env = Record<string, string | undefined>;

/**
 * Lee la conexión del entorno.
 * - `DATABASE_URL` (postgres://usuario:clave@host:puerto/base) tiene prioridad. Se ignora lo que
 *   venga después del `?` (por ejemplo `sslmode=require`): el SSL se decide solo con las variables DB_SSL*.
 * - `DB_SSL=true` activa SSL (los servicios gestionados como Aiven lo exigen). Con `DB_SSL_CA`
 *   (el contenido del certificado de la CA) se verifica el servidor; sin ella hay que poner
 *   `DB_SSL_REJECT_UNAUTHORIZED=false`.
 */
export function databaseConnection(env: Env): DatabaseConnection {
  const url = env.DATABASE_URL ? new URL(env.DATABASE_URL) : null;
  const connection: DatabaseConnection = url
    ? {
        host: url.hostname,
        port: Number(url.port || 5432),
        username: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: decodeURIComponent(url.pathname.slice(1)),
      }
    : {
        host: env.DB_HOST ?? 'localhost',
        port: Number(env.DB_PORT ?? 5432),
        username: env.DB_USER ?? 'postgres',
        password: env.DB_PASSWORD ?? '',
        database: env.DB_NAME ?? 'gym_db',
      };

  // DB_NAME manda sobre la URL para poder usar otra base en las pruebas.
  if (url && env.DB_NAME) connection.database = env.DB_NAME;

  if (env.DB_SSL === 'true') {
    const ca = env.DB_SSL_CA?.replace(/\\n/g, '\n');
    connection.ssl = {
      rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(ca && { ca }),
    };
  }
  return connection;
}
