import { databaseConnection } from './database-config.js';

describe('databaseConnection', () => {
  it('usa valores locales por defecto', () => {
    expect(databaseConnection({})).toEqual({
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: '',
      database: 'gym_db',
    });
  });

  it('lee las variables por separado', () => {
    expect(
      databaseConnection({
        DB_HOST: 'db',
        DB_PORT: '6000',
        DB_USER: 'u',
        DB_PASSWORD: 'p',
        DB_NAME: 'x',
      }),
    ).toMatchObject({
      host: 'db',
      port: 6000,
      username: 'u',
      password: 'p',
      database: 'x',
    });
  });

  it('interpreta DATABASE_URL, con caracteres especiales en la clave, e ignora sslmode', () => {
    const c = databaseConnection({
      DATABASE_URL:
        'postgres://avnadmin:p%40ss%2Fw@pg-1.aivencloud.com:12345/defaultdb?sslmode=require',
    });
    expect(c).toEqual({
      host: 'pg-1.aivencloud.com',
      port: 12345,
      username: 'avnadmin',
      password: 'p@ss/w',
      database: 'defaultdb',
    });
  });

  it('con DATABASE_URL, la base es la de la URL aunque exista DB_NAME', () => {
    expect(
      databaseConnection({
        DATABASE_URL: 'postgres://u:p@h:1/defaultdb',
        DB_NAME: 'gym_db',
      }).database,
    ).toBe('defaultdb');
  });

  it('SSL: verifica con CA, o sin verificar si se indica', () => {
    const conCa = databaseConnection({ DB_SSL: 'true', DB_SSL_CA: 'A\\nB' });
    expect(conCa.ssl).toEqual({ rejectUnauthorized: true, ca: 'A\nB' });
    const sinVerificar = databaseConnection({
      DB_SSL: 'true',
      DB_SSL_REJECT_UNAUTHORIZED: 'false',
    });
    expect(sinVerificar.ssl).toEqual({ rejectUnauthorized: false });
    expect(databaseConnection({}).ssl).toBeUndefined();
  });
});
