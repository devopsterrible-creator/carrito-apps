import type { paths } from '@carrito/api-client';
import createClient from 'openapi-fetch';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorPin } from '../dispositivo';
import { ErrorSesion } from '../tipos';
import { crearServiciosReales, type GestorBloqueos } from './index';

type Respuesta =
  | { estado: number; cuerpo?: unknown; texto?: string; despuesDe?: Promise<unknown> }
  | 'red';

interface Llamada {
  metodo: string;
  ruta: string;
  consulta: string;
  autorizacion: string | null;
  claveIdempotencia: string | null;
  cuerpo: unknown;
}

const ID_CAJA = '11111111-1111-4111-8111-111111111111';
const ID_CAJA_2 = '22222222-2222-4222-8222-222222222222';
const ID_PERSONA = '33333333-3333-4333-8333-333333333333';
const ID_PERSONA_2 = '44444444-4444-4444-8444-444444444444';
const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function futuro(segundos = 900): string {
  return new Date(Date.now() + segundos * 1000).toISOString();
}

function sesionJson(tokenAcceso: string, venceEn = futuro()) {
  return {
    tokenAcceso,
    venceEn,
    perfil: {
      nombre: 'Ana Pérez',
      esPlataforma: false,
      roles: ['administracion'],
      nombreNegocio: null,
    },
  };
}

function sesionDispositivoJson(tokenAcceso: string, venceEn = futuro()) {
  return {
    tokenAcceso,
    venceEn,
    dispositivo: { id: 'disp-1', nombreLocal: 'Local Centro', nombreCaja: 'Caja 1' },
  };
}

function problema(estado: number, codigo: string, extra: Record<string, unknown> = {}): Respuesta {
  return {
    estado,
    cuerpo: {
      type: 'about:blank',
      title: 'Problema',
      status: estado,
      codigo,
      correlacionId: 'corr-1',
      ...extra,
    },
  };
}

function crearServidor() {
  const llamadas: Llamada[] = [];
  const noProgramadas: string[] = [];
  const guiones = new Map<string, Respuesta[]>();

  const programar = (clave: string, ...respuestas: Respuesta[]) => {
    guiones.set(clave, [...(guiones.get(clave) ?? []), ...respuestas]);
  };

  const fetchFalso = async (peticion: Request): Promise<Response> => {
    const url = new URL(peticion.url);
    const texto = await peticion.clone().text();
    llamadas.push({
      metodo: peticion.method,
      ruta: url.pathname,
      consulta: url.search,
      autorizacion: peticion.headers.get('authorization'),
      claveIdempotencia: peticion.headers.get('idempotency-key'),
      cuerpo: texto ? JSON.parse(texto) : undefined,
    });
    const clave = `${peticion.method} ${url.pathname}`;
    const respuesta = guiones.get(clave)?.shift();
    if (!respuesta) {
      noProgramadas.push(clave);
      return new Response(null, { status: 418 });
    }
    if (respuesta === 'red') {
      throw new TypeError('Failed to fetch');
    }
    if (respuesta.despuesDe) {
      await respuesta.despuesDe;
    }
    if (respuesta.texto !== undefined) {
      return new Response(respuesta.texto, {
        status: respuesta.estado,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (respuesta.cuerpo === undefined) {
      return new Response(null, { status: respuesta.estado });
    }
    return new Response(JSON.stringify(respuesta.cuerpo), {
      status: respuesta.estado,
      headers: {
        'content-type': respuesta.estado >= 400 ? 'application/problem+json' : 'application/json',
      },
    });
  };

  return {
    llamadas,
    noProgramadas,
    programar,
    fetch: fetchFalso,
    de: (clave: string) => llamadas.filter((l) => `${l.metodo} ${l.ruta}` === clave),
  };
}

function crearBloqueosFalsos() {
  const nombres: string[] = [];
  const colas = new Map<string, Promise<unknown>>();
  const gestor: GestorBloqueos = {
    request: <T>(nombre: string, callback: () => Promise<T>): Promise<T> => {
      nombres.push(nombre);
      const previo = colas.get(nombre) ?? Promise.resolve();
      const actual = previo.then(
        () => callback(),
        () => callback(),
      );
      colas.set(
        nombre,
        actual.catch(() => undefined),
      );
      return actual;
    },
  };
  return { gestor, nombres };
}

function crearEntorno(opciones: { bloqueos?: GestorBloqueos | null } = {}) {
  const servidor = crearServidor();
  const cliente = createClient<paths>({ baseUrl: 'http://api.prueba', fetch: servidor.fetch });
  let contador = 0;
  const servicios = crearServiciosReales({
    cliente,
    bloqueos: opciones.bloqueos === undefined ? null : opciones.bloqueos,
    generarUuid: () => {
      contador += 1;
      return `00000000-0000-4000-8000-${String(contador).padStart(12, '0')}`;
    },
  });
  return { servidor, servicios };
}

async function resultadoDe(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (error: unknown) {
    if (error instanceof ErrorSesion || error instanceof ErrorPin) {
      return `${error.name}:${error.codigo}`;
    }
    throw error;
  }
  return 'sin error';
}

const LOGIN = 'POST /api/v1/auth/login';
const REFRESCAR_CUENTA = 'POST /api/v1/auth/refrescar';
const SALIR = 'POST /api/v1/auth/salir';
const CAJAS = 'GET /api/v1/cajas';
const VINCULAR = 'POST /api/v1/dispositivos';
const REFRESCAR_EQUIPO = 'POST /api/v1/dispositivos/refrescar';
const PERSONAS = 'GET /api/v1/dispositivos/personas';
const VERIFICAR_PIN = 'POST /api/v1/pin/verificar';

describe('servicio real: sesión de la cuenta', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ingresar entrega la sesión, convierte nombreNegocio nulo y envía correo y clave', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-cuenta-1') },
    });

    const resultado = await servicios.sesion.ingresar('dueno@ejemplo.cl', 'prueba-123456');

    expect(resultado.tipo).toBe('sesion');
    if (resultado.tipo !== 'sesion') return;
    expect(resultado.sesion.tokenAcceso).toBe('tok-cuenta-1');
    expect(resultado.sesion.perfil.nombreNegocio).toBeUndefined();
    expect(resultado.sesion.perfil.roles).toEqual(['administracion']);
    expect(servidor.de(LOGIN)[0].cuerpo).toEqual({
      correo: 'dueno@ejemplo.cl',
      clave: 'prueba-123456',
    });
    expect(servidor.noProgramadas).toEqual([]);
  });

  it('ingresar conserva el nombre del negocio cuando viene', async () => {
    const { servidor, servicios } = crearEntorno();
    const sesion = sesionJson('tok-cuenta-1');
    servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: {
        tipo: 'sesion',
        sesion: { ...sesion, perfil: { ...sesion.perfil, nombreNegocio: 'Local Centro' } },
      },
    });
    const resultado = await servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    if (resultado.tipo !== 'sesion') throw new Error('se esperaba una sesión');
    expect(resultado.sesion.perfil.nombreNegocio).toBe('Local Centro');
  });

  it('ingresar devuelve el desafío de segundo factor y el del alta con su URI', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(
      LOGIN,
      { estado: 200, cuerpo: { tipo: 'segundo_factor', desafio: 'desafio-a' } },
      {
        estado: 200,
        cuerpo: {
          tipo: 'alta_segundo_factor',
          desafio: 'desafio-b',
          uriOtp: 'otpauth://totp/Brassa:nuevo@ejemplo.cl?secret=JBSWY3DPEHPK3PXP',
        },
      },
    );

    expect(await servicios.sesion.ingresar('dagn@ejemplo.cl', 'x')).toEqual({
      tipo: 'segundo_factor',
      desafio: 'desafio-a',
    });
    expect(await servicios.sesion.ingresar('nuevo@ejemplo.cl', 'x')).toEqual({
      tipo: 'alta_segundo_factor',
      desafio: 'desafio-b',
      uriOtp: 'otpauth://totp/Brassa:nuevo@ejemplo.cl?secret=JBSWY3DPEHPK3PXP',
    });
  });

  it('verificarSegundoFactor envía desafío y código y devuelve la sesión', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar('POST /api/v1/auth/segundo-factor', {
      estado: 200,
      cuerpo: sesionJson('tok-cuenta-2'),
    });

    const sesion = await servicios.sesion.verificarSegundoFactor('desafio-a', '123456');

    expect(sesion.tokenAcceso).toBe('tok-cuenta-2');
    expect(servidor.de('POST /api/v1/auth/segundo-factor')[0].cuerpo).toEqual({
      desafio: 'desafio-a',
      codigo: '123456',
    });
  });

  it('refrescar devuelve la sesión nueva', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-cuenta-3') });
    const sesion = await servicios.sesion.refrescar();
    expect(sesion?.tokenAcceso).toBe('tok-cuenta-3');
    expect(servidor.de(REFRESCAR_CUENTA)).toHaveLength(1);
  });

  it('refrescar con 401 NO_AUTENTICADO devuelve null, no un error', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(REFRESCAR_CUENTA, problema(401, 'NO_AUTENTICADO'));
    expect(await servicios.sesion.refrescar()).toBeNull();
  });

  it('refrescar distingue fallo del servidor y falta de red', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(
      REFRESCAR_CUENTA,
      problema(500, 'ERROR_INTERNO'),
      'red',
    );
    expect(await resultadoDe(servicios.sesion.refrescar())).toBe('ErrorSesion:desconocido');
    expect(await resultadoDe(servicios.sesion.refrescar())).toBe('ErrorSesion:sin_conexion');
  });

  it('salir llama a /auth/salir y borra el token de la cuenta', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(
      LOGIN,
      { estado: 200, cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-cuenta-1') } },
    );
    servidor.programar(SALIR, { estado: 204 });
    servidor.programar(REFRESCAR_CUENTA, problema(401, 'NO_AUTENTICADO'));

    await servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    await servicios.sesion.salir();

    expect(servidor.de(SALIR)).toHaveLength(1);
    // Sin token en memoria, listar cajas primero intenta refrescar y nunca reusa el token anterior.
    expect(await resultadoDe(servicios.dispositivo.listarCajas())).toBe('ErrorPin:desconocido');
    expect(servidor.de(REFRESCAR_CUENTA)).toHaveLength(1);
    expect(servidor.de(CAJAS)).toHaveLength(0);
  });

  it('salir borra el token aunque el servidor falle', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(
      LOGIN,
      { estado: 200, cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-cuenta-1') } },
    );
    servidor.programar(SALIR, problema(500, 'ERROR_INTERNO'));
    servidor.programar(REFRESCAR_CUENTA, problema(401, 'NO_AUTENTICADO'));

    await servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    expect(await resultadoDe(servicios.sesion.salir())).toBe('ErrorSesion:desconocido');
    expect(await resultadoDe(servicios.dispositivo.listarCajas())).toBe('ErrorPin:desconocido');
    expect(servidor.de(CAJAS)).toHaveLength(0);
  });

  it('pedirRecuperacion, restablecerClave y aceptarInvitacion envían el cuerpo del contrato', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar('POST /api/v1/auth/recuperar', { estado: 204 });
    servidor.programar('POST /api/v1/auth/restablecer', { estado: 204 });
    servidor.programar('POST /api/v1/auth/invitaciones/aceptar', { estado: 204 });

    await servicios.sesion.pedirRecuperacion('dueno@ejemplo.cl');
    await servicios.sesion.restablecerClave('enlace-1', 'clave-nueva-10');
    await servicios.sesion.aceptarInvitacion('enlace-2', 'Camila Soto', 'clave-nueva-11');

    expect(servidor.de('POST /api/v1/auth/recuperar')[0].cuerpo).toEqual({
      correo: 'dueno@ejemplo.cl',
    });
    expect(servidor.de('POST /api/v1/auth/restablecer')[0].cuerpo).toEqual({
      token: 'enlace-1',
      clave: 'clave-nueva-10',
    });
    expect(servidor.de('POST /api/v1/auth/invitaciones/aceptar')[0].cuerpo).toEqual({
      token: 'enlace-2',
      nombre: 'Camila Soto',
      clave: 'clave-nueva-11',
    });
    expect(servidor.noProgramadas).toEqual([]);
  });

  const casosErrorSesion: Array<[string, Respuesta, string]> = [
    ['CREDENCIALES_INVALIDAS', problema(401, 'CREDENCIALES_INVALIDAS'), 'credenciales'],
    ['DEMASIADAS_PETICIONES', problema(429, 'DEMASIADAS_PETICIONES'), 'demasiados_intentos'],
    ['CODIGO_INVALIDO', problema(422, 'CODIGO_INVALIDO'), 'codigo_invalido'],
    ['DESAFIO_VENCIDO', problema(401, 'DESAFIO_VENCIDO'), 'desafio_vencido'],
    ['ENLACE_INVALIDO', problema(422, 'ENLACE_INVALIDO'), 'enlace_invalido'],
    ['CLAVE_DEBIL', problema(422, 'CLAVE_DEBIL'), 'clave_debil'],
    ['un código desconocido', problema(400, 'OTRO_CODIGO'), 'desconocido'],
    ['501 con código', problema(501, 'NO_IMPLEMENTADO'), 'desconocido'],
    ['501 sin cuerpo', { estado: 501 }, 'desconocido'],
    ['un cuerpo que no es JSON', { estado: 502, texto: '<html>Bad Gateway</html>' }, 'desconocido'],
    ['falta de red', 'red', 'sin_conexion'],
  ];

  it.each(casosErrorSesion)('convierte %s en ErrorSesion %s', async (_nombre, respuesta, codigo) => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(LOGIN, respuesta);
    expect(await resultadoDe(servicios.sesion.ingresar('a@ejemplo.cl', 'x'))).toBe(
      `ErrorSesion:${codigo}`,
    );
  });

  it('aplica la misma conversión de errores en cada operación de sesión', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar('POST /api/v1/auth/segundo-factor', problema(401, 'DESAFIO_VENCIDO'));
    servidor.programar('POST /api/v1/auth/recuperar', problema(429, 'DEMASIADAS_PETICIONES'));
    servidor.programar('POST /api/v1/auth/restablecer', problema(422, 'CLAVE_DEBIL'));
    servidor.programar('POST /api/v1/auth/invitaciones/aceptar', problema(422, 'ENLACE_INVALIDO'));

    expect(await resultadoDe(servicios.sesion.verificarSegundoFactor('d', '123456'))).toBe(
      'ErrorSesion:desafio_vencido',
    );
    expect(await resultadoDe(servicios.sesion.pedirRecuperacion('a@ejemplo.cl'))).toBe(
      'ErrorSesion:demasiados_intentos',
    );
    expect(await resultadoDe(servicios.sesion.restablecerClave('t', 'corta'))).toBe(
      'ErrorSesion:clave_debil',
    );
    expect(await resultadoDe(servicios.sesion.aceptarInvitacion('t', 'Ana', 'x'))).toBe(
      'ErrorSesion:enlace_invalido',
    );
  });
});

describe('servicio real: equipo y PIN', () => {
  async function conCuenta() {
    const entorno = crearEntorno();
    entorno.servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-cuenta') },
    });
    await entorno.servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    return entorno;
  }

  async function conEquipo(tokenEquipo = 'tok-equipo') {
    const entorno = await conCuenta();
    entorno.servidor.programar(VINCULAR, {
      estado: 201,
      cuerpo: sesionDispositivoJson(tokenEquipo),
    });
    await entorno.servicios.dispositivo.vincular(ID_CAJA);
    return entorno;
  }

  it('obtenerDispositivo usa /dispositivos/refrescar y entrega el equipo', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(REFRESCAR_EQUIPO, { estado: 200, cuerpo: sesionDispositivoJson('tok-equipo') });
    expect(await servicios.dispositivo.obtenerDispositivo()).toEqual({
      id: 'disp-1',
      nombreLocal: 'Local Centro',
      nombreCaja: 'Caja 1',
    });
  });

  it('obtenerDispositivo con 401 NO_AUTENTICADO devuelve null; DISPOSITIVO_REVOCADO es error', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(
      REFRESCAR_EQUIPO,
      problema(401, 'NO_AUTENTICADO'),
      problema(401, 'DISPOSITIVO_REVOCADO'),
      'red',
    );
    expect(await servicios.dispositivo.obtenerDispositivo()).toBeNull();
    expect(await resultadoDe(servicios.dispositivo.obtenerDispositivo())).toBe(
      'ErrorPin:dispositivo_revocado',
    );
    expect(await resultadoDe(servicios.dispositivo.obtenerDispositivo())).toBe(
      'ErrorPin:sin_conexion',
    );
  });

  it('listarCajas recorre todas las páginas con el cursor y usa el token de la cuenta', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(
      CAJAS,
      {
        estado: 200,
        cuerpo: {
          elementos: [{ id: ID_CAJA, nombre: 'Caja 1', nombreLocal: 'Local Centro' }],
          siguiente: 'pagina-2',
        },
      },
      {
        estado: 200,
        cuerpo: {
          elementos: [{ id: ID_CAJA_2, nombre: 'Caja 2', nombreLocal: 'Local Centro' }],
          siguiente: 'pagina-3',
        },
      },
      { estado: 200, cuerpo: { elementos: [], siguiente: null } },
    );

    const cajas = await servicios.dispositivo.listarCajas();

    expect(cajas).toEqual([
      { id: ID_CAJA, nombreCaja: 'Caja 1', nombreLocal: 'Local Centro' },
      { id: ID_CAJA_2, nombreCaja: 'Caja 2', nombreLocal: 'Local Centro' },
    ]);
    const llamadas = servidor.de(CAJAS);
    expect(llamadas.map((l) => l.consulta)).toEqual(['', '?cursor=pagina-2', '?cursor=pagina-3']);
    expect(llamadas.every((l) => l.autorizacion === 'Bearer tok-cuenta')).toBe(true);
  });

  it('listarCajas sin token de cuenta lo recupera con el refresco antes de pedir las cajas', async () => {
    const { servidor, servicios } = crearEntorno();
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-refrescado') });
    servidor.programar(CAJAS, { estado: 200, cuerpo: { elementos: [], siguiente: null } });

    await servicios.dispositivo.listarCajas();

    expect(servidor.llamadas.map((l) => `${l.metodo} ${l.ruta}`)).toEqual([
      REFRESCAR_CUENTA,
      CAJAS,
    ]);
    expect(servidor.de(CAJAS)[0].autorizacion).toBe('Bearer tok-refrescado');
  });

  it('listarCajas se detiene si el servidor repite el cursor', async () => {
    const { servidor, servicios } = await conCuenta();
    const pagina = { elementos: [], siguiente: 'siempre-igual' };
    servidor.programar(
      CAJAS,
      { estado: 200, cuerpo: pagina },
      { estado: 200, cuerpo: pagina },
      { estado: 200, cuerpo: pagina },
    );
    expect(await resultadoDe(servicios.dispositivo.listarCajas())).toBe('ErrorPin:desconocido');
    expect(servidor.de(CAJAS).length).toBeLessThanOrEqual(2);
  });

  it('vincular envía caja, token de la cuenta y una Idempotency-Key UUID, y guarda el token del equipo', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(VINCULAR, { estado: 201, cuerpo: sesionDispositivoJson('tok-equipo') });
    servidor.programar(PERSONAS, {
      estado: 200,
      cuerpo: { elementos: [{ id: ID_PERSONA, nombre: 'Camila' }], siguiente: null },
    });

    const dispositivo = await servicios.dispositivo.vincular(ID_CAJA);
    await servicios.dispositivo.listarPersonas();

    expect(dispositivo).toEqual({ id: 'disp-1', nombreLocal: 'Local Centro', nombreCaja: 'Caja 1' });
    const llamada = servidor.de(VINCULAR)[0];
    expect(llamada.cuerpo).toEqual({ cajaId: ID_CAJA });
    expect(llamada.autorizacion).toBe('Bearer tok-cuenta');
    expect(llamada.claveIdempotencia).toMatch(FORMATO_UUID);
    // El token del equipo y el de la cuenta no se mezclan.
    expect(servidor.de(PERSONAS)[0].autorizacion).toBe('Bearer tok-equipo');
  });

  it('un reintento tras un fallo de red reutiliza la clave; un intento nuevo usa otra', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(
      VINCULAR,
      'red',
      problema(503, 'NO_DISPONIBLE'),
      { estado: 201, cuerpo: sesionDispositivoJson('tok-equipo') },
      { estado: 201, cuerpo: sesionDispositivoJson('tok-equipo-2') },
    );

    expect(await resultadoDe(servicios.dispositivo.vincular(ID_CAJA))).toBe('ErrorPin:sin_conexion');
    expect(await resultadoDe(servicios.dispositivo.vincular(ID_CAJA))).toBe('ErrorPin:desconocido');
    await servicios.dispositivo.vincular(ID_CAJA);
    await servicios.dispositivo.vincular(ID_CAJA);

    const claves = servidor.de(VINCULAR).map((l) => l.claveIdempotencia);
    expect(claves[0]).toBe(claves[1]);
    expect(claves[1]).toBe(claves[2]);
    expect(claves[3]).not.toBe(claves[2]);
  });

  it('tras una respuesta definitiva o con otra caja, el intento siguiente usa una clave nueva', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(
      VINCULAR,
      problema(403, 'SIN_PERMISO'),
      'red',
      { estado: 201, cuerpo: sesionDispositivoJson('tok-equipo') },
    );

    expect(await resultadoDe(servicios.dispositivo.vincular(ID_CAJA))).toBe('ErrorPin:sin_permiso');
    expect(await resultadoDe(servicios.dispositivo.vincular(ID_CAJA))).toBe('ErrorPin:sin_conexion');
    await servicios.dispositivo.vincular(ID_CAJA_2);

    const claves = servidor.de(VINCULAR).map((l) => l.claveIdempotencia);
    expect(new Set(claves).size).toBe(3);
  });

  it('usa crypto.randomUUID cuando no se inyecta un generador', async () => {
    const servidor = crearServidor();
    const cliente = createClient<paths>({ baseUrl: 'http://api.prueba', fetch: servidor.fetch });
    const servicios = crearServiciosReales({ cliente, bloqueos: null });
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-cuenta') });
    servidor.programar(VINCULAR, { estado: 201, cuerpo: sesionDispositivoJson('tok-equipo') });
    await servicios.dispositivo.vincular(ID_CAJA);
    expect(servidor.de(VINCULAR)[0].claveIdempotencia).toMatch(FORMATO_UUID);
  });

  it('listarPersonas recorre las páginas con el token del equipo', async () => {
    const { servidor, servicios } = await conEquipo();
    servidor.programar(
      PERSONAS,
      {
        estado: 200,
        cuerpo: { elementos: [{ id: ID_PERSONA, nombre: 'Camila' }], siguiente: 'p2' },
      },
      {
        estado: 200,
        cuerpo: { elementos: [{ id: ID_PERSONA_2, nombre: 'Diego' }], siguiente: null },
      },
    );

    expect(await servicios.dispositivo.listarPersonas()).toEqual([
      { id: ID_PERSONA, nombre: 'Camila' },
      { id: ID_PERSONA_2, nombre: 'Diego' },
    ]);
    const llamadas = servidor.de(PERSONAS);
    expect(llamadas.map((l) => l.consulta)).toEqual(['', '?cursor=p2']);
    expect(llamadas.every((l) => l.autorizacion === 'Bearer tok-equipo')).toBe(true);
  });

  it('si el token del equipo venció, lo refresca una vez antes de seguir', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(VINCULAR, {
      estado: 201,
      cuerpo: sesionDispositivoJson('tok-viejo', new Date(Date.now() - 1000).toISOString()),
    });
    servidor.programar(REFRESCAR_EQUIPO, { estado: 200, cuerpo: sesionDispositivoJson('tok-nuevo') });
    servidor.programar(PERSONAS, { estado: 200, cuerpo: { elementos: [], siguiente: null } });
    await servicios.dispositivo.vincular(ID_CAJA);

    await servicios.dispositivo.listarPersonas();

    expect(servidor.de(REFRESCAR_EQUIPO)).toHaveLength(1);
    expect(servidor.de(PERSONAS)[0].autorizacion).toBe('Bearer tok-nuevo');
  });

  it('si el servidor rechaza el token del equipo con 401, refresca una sola vez y reintenta una sola vez', async () => {
    const { servidor, servicios } = await conEquipo();
    servidor.programar(
      PERSONAS,
      problema(401, 'NO_AUTENTICADO'),
      { estado: 200, cuerpo: { elementos: [], siguiente: null } },
    );
    servidor.programar(REFRESCAR_EQUIPO, { estado: 200, cuerpo: sesionDispositivoJson('tok-nuevo') });

    await servicios.dispositivo.listarPersonas();
    expect(servidor.de(REFRESCAR_EQUIPO)).toHaveLength(1);
    expect(servidor.de(PERSONAS).map((l) => l.autorizacion)).toEqual([
      'Bearer tok-equipo',
      'Bearer tok-nuevo',
    ]);

    // Si vuelve a fallar, no hay bucle: un solo refresco y un solo reintento.
    servidor.programar(
      PERSONAS,
      problema(401, 'NO_AUTENTICADO'),
      problema(401, 'NO_AUTENTICADO'),
    );
    servidor.programar(REFRESCAR_EQUIPO, { estado: 200, cuerpo: sesionDispositivoJson('tok-otro') });
    expect(await resultadoDe(servicios.dispositivo.listarPersonas())).toBe('ErrorPin:desconocido');
    expect(servidor.de(REFRESCAR_EQUIPO)).toHaveLength(2);
    expect(servidor.de(PERSONAS)).toHaveLength(4);
  });

  it('verificarPin envía persona, PIN y acción con el token del equipo y entrega el token de acción', async () => {
    const { servidor, servicios } = await conEquipo();
    const venceEn = futuro(120);
    servidor.programar(VERIFICAR_PIN, {
      estado: 200,
      cuerpo: { tokenAccion: 'tok-accion', venceEn },
    });

    const resultado = await servicios.dispositivo.verificarPin(ID_PERSONA, '1234', 'cobrar');

    expect(resultado).toEqual({ tokenAccion: 'tok-accion', venceEn });
    const llamada = servidor.de(VERIFICAR_PIN)[0];
    expect(llamada.cuerpo).toEqual({ personaId: ID_PERSONA, pin: '1234', accion: 'cobrar' });
    expect(llamada.autorizacion).toBe('Bearer tok-equipo');
  });

  it('verificarPin con PIN_BLOQUEADO entrega bloqueadoHasta', async () => {
    const { servidor, servicios } = await conEquipo();
    const bloqueadoHasta = futuro(300);
    servidor.programar(VERIFICAR_PIN, problema(429, 'PIN_BLOQUEADO', { bloqueadoHasta }));

    try {
      await servicios.dispositivo.verificarPin(ID_PERSONA, '1234', 'cobrar');
      throw new Error('se esperaba un error');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(ErrorPin);
      if (!(error instanceof ErrorPin)) return;
      expect(error.codigo).toBe('bloqueado');
      expect(error.bloqueadoHasta).toBe(bloqueadoHasta);
    }
  });

  const casosErrorPin: Array<[string, Respuesta, string]> = [
    ['PIN_INCORRECTO', problema(422, 'PIN_INCORRECTO'), 'pin_incorrecto'],
    ['SIN_PERMISO', problema(403, 'SIN_PERMISO'), 'sin_permiso'],
    ['DISPOSITIVO_REVOCADO', problema(401, 'DISPOSITIVO_REVOCADO'), 'dispositivo_revocado'],
    ['DEMASIADAS_PETICIONES', problema(429, 'DEMASIADAS_PETICIONES'), 'desconocido'],
    ['un código desconocido', problema(400, 'OTRO_CODIGO'), 'desconocido'],
    ['501 con código', problema(501, 'NO_IMPLEMENTADO'), 'desconocido'],
    ['501 sin cuerpo', { estado: 501 }, 'desconocido'],
    ['falta de red', 'red', 'sin_conexion'],
  ];

  it.each(casosErrorPin)('verificarPin convierte %s en ErrorPin %s', async (_n, respuesta, codigo) => {
    const { servidor, servicios } = await conEquipo();
    servidor.programar(VERIFICAR_PIN, respuesta);
    expect(
      await resultadoDe(servicios.dispositivo.verificarPin(ID_PERSONA, '1234', 'cobrar')),
    ).toBe(`ErrorPin:${codigo}`);
  });

  it('DISPOSITIVO_REVOCADO al refrescar el equipo vencido es un error', async () => {
    const { servidor, servicios } = await conCuenta();
    servidor.programar(VINCULAR, {
      estado: 201,
      cuerpo: sesionDispositivoJson('tok-viejo', new Date(Date.now() - 1000).toISOString()),
    });
    servidor.programar(REFRESCAR_EQUIPO, problema(401, 'DISPOSITIVO_REVOCADO'));
    await servicios.dispositivo.vincular(ID_CAJA);

    expect(await resultadoDe(servicios.dispositivo.listarPersonas())).toBe(
      'ErrorPin:dispositivo_revocado',
    );
    expect(servidor.de(PERSONAS)).toHaveLength(0);
  });
});

describe('servicio real: refresco entre pestañas', () => {
  afterEach(() => {
    Reflect.deleteProperty(window.navigator, 'locks');
  });

  it('usa un nombre de bloqueo para la cuenta y otro para el equipo', async () => {
    const { gestor, nombres } = crearBloqueosFalsos();
    const { servidor, servicios } = crearEntorno({ bloqueos: gestor });
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-cuenta') });
    servidor.programar(REFRESCAR_EQUIPO, { estado: 200, cuerpo: sesionDispositivoJson('tok-equipo') });

    await servicios.sesion.refrescar();
    await servicios.dispositivo.obtenerDispositivo();

    expect(nombres).toHaveLength(2);
    expect(nombres[0]).not.toBe(nombres[1]);
    expect(nombres[0]).toMatch(/cuenta/);
    expect(nombres[1]).toMatch(/equipo/);
  });

  it('dos refrescos simultáneos en la misma pestaña hacen una sola petición', async () => {
    const { gestor, nombres } = crearBloqueosFalsos();
    const { servidor, servicios } = crearEntorno({ bloqueos: gestor });
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-cuenta') });

    const [a, b] = await Promise.all([servicios.sesion.refrescar(), servicios.sesion.refrescar()]);

    expect(a?.tokenAcceso).toBe('tok-cuenta');
    expect(b?.tokenAcceso).toBe('tok-cuenta');
    expect(servidor.de(REFRESCAR_CUENTA)).toHaveLength(1);
    expect(nombres).toHaveLength(1);
  });

  function crearPestanasConRefrescoRotativo(bloqueos: GestorBloqueos | null) {
    let galleta = 1;
    let reutilizada = false;
    let emitidas = 0;
    const fetchPestana = async (_peticion: Request): Promise<Response> => {
      const miGalleta = galleta;
      await Promise.resolve();
      await Promise.resolve();
      if (miGalleta !== galleta) {
        reutilizada = true;
        return new Response(
          JSON.stringify({
            type: 'about:blank',
            title: 'No autenticado',
            status: 401,
            codigo: 'NO_AUTENTICADO',
            correlacionId: 'c',
          }),
          { status: 401, headers: { 'content-type': 'application/json' } },
        );
      }
      galleta += 1;
      emitidas += 1;
      return new Response(JSON.stringify(sesionJson(`tok-${emitidas}`)), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const nueva = () =>
      crearServiciosReales({
        cliente: createClient<paths>({ baseUrl: 'http://api.prueba', fetch: fetchPestana }),
        bloqueos,
      });
    return { pestanaA: nueva(), pestanaB: nueva(), reutilizada: () => reutilizada };
  }

  it('con bloqueo, dos pestañas que refrescan a la vez se turnan y ninguna reutiliza el refresco', async () => {
    const { gestor } = crearBloqueosFalsos();
    const { pestanaA, pestanaB, reutilizada } = crearPestanasConRefrescoRotativo(gestor);

    const [a, b] = await Promise.all([
      pestanaA.sesion.refrescar(),
      pestanaB.sesion.refrescar(),
    ]);

    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(reutilizada()).toBe(false);
  });

  it('sin bloqueo (control), las mismas dos pestañas sí chocan', async () => {
    const { pestanaA, pestanaB, reutilizada } = crearPestanasConRefrescoRotativo(null);

    const resultados = await Promise.all([
      pestanaA.sesion.refrescar(),
      pestanaB.sesion.refrescar(),
    ]);

    expect(reutilizada()).toBe(true);
    expect(resultados.filter((r) => r === null)).toHaveLength(1);
  });

  it('usa navigator.locks cuando existe y refresca directo cuando no existe', async () => {
    const servidor = crearServidor();
    const cliente = createClient<paths>({ baseUrl: 'http://api.prueba', fetch: servidor.fetch });
    servidor.programar(
      REFRESCAR_CUENTA,
      { estado: 200, cuerpo: sesionJson('tok-1') },
      { estado: 200, cuerpo: sesionJson('tok-2') },
    );

    // Sin navigator.locks: refresca directo.
    const sinBloqueos = crearServiciosReales({ cliente });
    expect((await sinBloqueos.sesion.refrescar())?.tokenAcceso).toBe('tok-1');

    // Con navigator.locks: lo usa, con el nombre de la cuenta.
    const request = vi.fn(async (_nombre: string, callback: () => Promise<unknown>) => callback());
    Object.defineProperty(window.navigator, 'locks', { configurable: true, value: { request } });
    const conBloqueos = crearServiciosReales({ cliente });
    expect((await conBloqueos.sesion.refrescar())?.tokenAcceso).toBe('tok-2');
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toMatch(/cuenta/);
  });
});

describe('servicio real: un refresco atrasado no reabre la sesión', () => {
  function liberable() {
    let liberar!: () => void;
    const espera = new Promise<void>((resolve) => {
      liberar = resolve;
    });
    return { espera, liberar };
  }

  async function esperarPeticiones(servidor: ReturnType<typeof crearServidor>, clave: string, n: number) {
    await vi.waitFor(() => {
      expect(servidor.de(clave)).toHaveLength(n);
    });
  }

  async function conCuentaIniciada() {
    const entorno = crearEntorno();
    entorno.servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-login') },
    });
    await entorno.servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    return entorno;
  }

  it('tras salir(), la respuesta atrasada no deja el token en memoria', async () => {
    const { servidor, servicios } = await conCuentaIniciada();
    const { espera, liberar } = liberable();
    servidor.programar(REFRESCAR_CUENTA, {
      estado: 200,
      cuerpo: sesionJson('tok-atrasado'),
      despuesDe: espera,
    });
    servidor.programar(SALIR, { estado: 204 });

    const refresco = servicios.sesion.refrescar();
    await esperarPeticiones(servidor, REFRESCAR_CUENTA, 1);
    await servicios.sesion.salir();
    liberar();
    expect(await refresco).toBeNull();

    // Sin token en memoria, listar cajas intenta refrescar y nunca usa el token atrasado.
    servidor.programar(REFRESCAR_CUENTA, problema(401, 'NO_AUTENTICADO'));
    expect(await resultadoDe(servicios.dispositivo.listarCajas())).toBe('ErrorPin:desconocido');
    expect(servidor.de(CAJAS)).toHaveLength(0);
  });

  it('un ingreso posterior no es pisado por el refresco viejo', async () => {
    const { servidor, servicios } = await conCuentaIniciada();
    const { espera, liberar } = liberable();
    servidor.programar(REFRESCAR_CUENTA, {
      estado: 200,
      cuerpo: sesionJson('tok-atrasado'),
      despuesDe: espera,
    });
    servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-nuevo-login') },
    });
    servidor.programar(CAJAS, { estado: 200, cuerpo: { elementos: [], siguiente: null } });

    const refresco = servicios.sesion.refrescar();
    await esperarPeticiones(servidor, REFRESCAR_CUENTA, 1);
    await servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    liberar();
    await refresco;

    await servicios.dispositivo.listarCajas();
    expect(servidor.de(CAJAS)[0].autorizacion).toBe('Bearer tok-nuevo-login');
  });

  it('un refresco pedido después de salir no comparte la petición vieja ni es pisado por ella', async () => {
    const { servidor, servicios } = await conCuentaIniciada();
    const { espera, liberar } = liberable();
    servidor.programar(
      REFRESCAR_CUENTA,
      { estado: 200, cuerpo: sesionJson('tok-atrasado'), despuesDe: espera },
      { estado: 200, cuerpo: sesionJson('tok-posterior') },
    );
    servidor.programar(SALIR, { estado: 204 });
    servidor.programar(CAJAS, { estado: 200, cuerpo: { elementos: [], siguiente: null } });

    const viejo = servicios.sesion.refrescar();
    await esperarPeticiones(servidor, REFRESCAR_CUENTA, 1);
    await servicios.sesion.salir();

    // Si compartiera la petición vieja (retenida) nunca terminaría: se espera un tiempo acotado.
    const posterior = await Promise.race([
      servicios.sesion.refrescar(),
      new Promise<'sin respuesta'>((resolve) => setTimeout(() => resolve('sin respuesta'), 50)),
    ]);
    expect(posterior).toMatchObject({ tokenAcceso: 'tok-posterior' });
    expect(servidor.de(REFRESCAR_CUENTA)).toHaveLength(2);

    liberar();
    await viejo;
    await servicios.dispositivo.listarCajas();
    expect(servidor.de(CAJAS)[0].autorizacion).toBe('Bearer tok-posterior');
  });
});

describe('servicio real: nada queda en el navegador', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('los tokens no llegan a localStorage, sessionStorage, cookies ni registros', async () => {
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    const registros = [
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
      vi.spyOn(console, 'debug'),
    ];
    const { servidor, servicios } = crearEntorno();
    servidor.programar(LOGIN, {
      estado: 200,
      cuerpo: { tipo: 'sesion', sesion: sesionJson('tok-cuenta-secreto') },
    });
    servidor.programar(VINCULAR, {
      estado: 201,
      cuerpo: sesionDispositivoJson('tok-equipo-secreto'),
    });
    servidor.programar(PERSONAS, {
      estado: 200,
      cuerpo: { elementos: [{ id: ID_PERSONA, nombre: 'Camila' }], siguiente: null },
    });
    servidor.programar(VERIFICAR_PIN, {
      estado: 200,
      cuerpo: { tokenAccion: 'tok-accion-secreto', venceEn: futuro(120) },
    });
    servidor.programar(REFRESCAR_CUENTA, { estado: 200, cuerpo: sesionJson('tok-cuenta-2-secreto') });
    servidor.programar(SALIR, { estado: 204 });

    await servicios.sesion.ingresar('dueno@ejemplo.cl', 'x');
    await servicios.dispositivo.vincular(ID_CAJA);
    await servicios.dispositivo.listarPersonas();
    await servicios.dispositivo.verificarPin(ID_PERSONA, '1234', 'cobrar');
    await servicios.sesion.refrescar();
    await servicios.sesion.salir();

    expect(guardar).not.toHaveBeenCalled();
    const todo = JSON.stringify({
      local: { ...window.localStorage },
      sesion: { ...window.sessionStorage },
      galletas: document.cookie,
      url: window.location.href,
    });
    for (const secreto of [
      'tok-cuenta-secreto',
      'tok-equipo-secreto',
      'tok-accion-secreto',
      'tok-cuenta-2-secreto',
      '1234',
    ]) {
      expect(todo).not.toContain(secreto);
    }
    for (const registro of registros) {
      expect(registro).not.toHaveBeenCalled();
    }
    expect(servidor.noProgramadas).toEqual([]);
  });

  it('crear los servicios no hace ninguna petición ni toca el almacenamiento', () => {
    const peticion = vi.spyOn(globalThis, 'fetch');
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    const leer = vi.spyOn(Storage.prototype, 'getItem');
    const servicios = crearServiciosReales();
    expect(Object.keys(servicios).sort()).toEqual(['dispositivo', 'sesion']);
    expect(peticion).not.toHaveBeenCalled();
    expect(guardar).not.toHaveBeenCalled();
    expect(leer).not.toHaveBeenCalled();
  });
});
