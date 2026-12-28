import { api, type ClienteApi } from '@carrito/api-client';
import {
  ErrorPin,
  type AccionSensible,
  type CajaDisponible,
  type CodigoErrorPin,
  type DispositivoVinculado,
  type PersonaDispositivo,
  type ResultadoVerificacionPin,
  type ServicioDispositivo,
} from '../dispositivo';
import {
  ErrorSesion,
  type CodigoErrorSesion,
  type ResultadoIngreso,
  type ServicioSesion,
  type Sesion,
} from '../tipos';

/** Nombres de los bloqueos entre pestañas: uno para la cuenta y otro para el equipo. */
const BLOQUEO_REFRESCO_CUENTA = 'carrito.refresco.cuenta';
const BLOQUEO_REFRESCO_EQUIPO = 'carrito.refresco.equipo';

/** Un token se considera vencido un poco antes de su hora para no usarlo en el límite. */
const MARGEN_VENCIMIENTO_MS = 5_000;

/** Subconjunto de `navigator.locks` que usa este servicio. */
export interface GestorBloqueos {
  request<T>(nombre: string, callback: () => Promise<T>): Promise<T>;
}

export interface OpcionesServiciosReales {
  /** Cliente generado. Por defecto, el de `@carrito/api-client`. */
  cliente?: ClienteApi;
  /**
   * Bloqueos para turnarse entre pestañas al refrescar.
   * Sin valor usa `navigator.locks` si existe; `null` refresca directo.
   */
  bloqueos?: GestorBloqueos | null;
  /** Generador de UUID para la clave de idempotencia. Por defecto, `crypto.randomUUID`. */
  generarUuid?: () => string;
}

export interface ServiciosReales {
  sesion: ServicioSesion;
  dispositivo: ServicioDispositivo;
}

type Fallo =
  | { red: true }
  | { red: false; estado: number; codigo: string | null; bloqueadoHasta: string | null };

type Resultado<D> = { ok: true; datos: D } | { ok: false; fallo: Fallo };

interface RespuestaCliente<D> {
  data?: D;
  error?: unknown;
  response: Response;
}

interface Pagina<E> {
  elementos: E[];
  siguiente: string | null;
}

interface Credencial {
  token: string;
  venceEnMs: number;
}

interface SesionApi {
  tokenAcceso: string;
  venceEn: string;
  perfil: {
    nombre: string;
    esPlataforma: boolean;
    roles: readonly string[];
    nombreNegocio?: string | null;
  };
}

const FALLO_DESCONOCIDO: Fallo = { red: false, estado: 0, codigo: null, bloqueadoHasta: null };

function leerFallo(estado: number, error: unknown): Fallo {
  let codigo: string | null = null;
  let bloqueadoHasta: string | null = null;
  if (typeof error === 'object' && error !== null) {
    if ('codigo' in error && typeof error.codigo === 'string') {
      codigo = error.codigo;
    }
    if ('bloqueadoHasta' in error && typeof error.bloqueadoHasta === 'string') {
      bloqueadoHasta = error.bloqueadoHasta;
    }
  }
  return { red: false, estado, codigo, bloqueadoHasta };
}

async function llamar<D>(pedir: () => Promise<RespuestaCliente<D>>): Promise<Resultado<D>> {
  let respuesta: RespuestaCliente<D>;
  try {
    respuesta = await pedir();
  } catch {
    return { ok: false, fallo: { red: true } };
  }
  if (respuesta.response.ok && respuesta.data !== undefined) {
    return { ok: true, datos: respuesta.data };
  }
  return { ok: false, fallo: leerFallo(respuesta.response.status, respuesta.error) };
}

async function llamarSinContenido(
  pedir: () => Promise<RespuestaCliente<unknown>>,
): Promise<Resultado<null>> {
  let respuesta: RespuestaCliente<unknown>;
  try {
    respuesta = await pedir();
  } catch {
    return { ok: false, fallo: { red: true } };
  }
  if (respuesta.response.ok) {
    return { ok: true, datos: null };
  }
  return { ok: false, fallo: leerFallo(respuesta.response.status, respuesta.error) };
}

function aErrorSesion(fallo: Fallo): ErrorSesion {
  if (fallo.red) return new ErrorSesion('sin_conexion');
  const codigos: Record<string, CodigoErrorSesion> = {
    CREDENCIALES_INVALIDAS: 'credenciales',
    DEMASIADAS_PETICIONES: 'demasiados_intentos',
    CODIGO_INVALIDO: 'codigo_invalido',
    DESAFIO_VENCIDO: 'desafio_vencido',
    ENLACE_INVALIDO: 'enlace_invalido',
    CLAVE_DEBIL: 'clave_debil',
  };
  const codigo = fallo.codigo === null ? undefined : codigos[fallo.codigo];
  return new ErrorSesion(codigo ?? 'desconocido');
}

function aErrorPin(fallo: Fallo): ErrorPin {
  if (fallo.red) return new ErrorPin('sin_conexion');
  const codigos: Record<string, CodigoErrorPin> = {
    PIN_INCORRECTO: 'pin_incorrecto',
    PIN_BLOQUEADO: 'bloqueado',
    SIN_PERMISO: 'sin_permiso',
    DISPOSITIVO_REVOCADO: 'dispositivo_revocado',
  };
  const codigo = fallo.codigo === null ? undefined : codigos[fallo.codigo];
  if (codigo === 'bloqueado') {
    return new ErrorPin('bloqueado', undefined, fallo.bloqueadoHasta ?? undefined);
  }
  return new ErrorPin(codigo ?? 'desconocido');
}

function aCredencial(token: string, venceEn: string): Credencial {
  const venceEnMs = Date.parse(venceEn);
  return { token, venceEnMs: Number.isNaN(venceEnMs) ? 0 : venceEnMs };
}

function estaVigente(credencial: Credencial | null): credencial is Credencial {
  return credencial !== null && credencial.venceEnMs - Date.now() > MARGEN_VENCIMIENTO_MS;
}

function convertirSesion(sesion: SesionApi): Sesion {
  const { perfil } = sesion;
  return {
    tokenAcceso: sesion.tokenAcceso,
    venceEn: sesion.venceEn,
    perfil: {
      nombre: perfil.nombre,
      esPlataforma: perfil.esPlataforma,
      roles: [...perfil.roles],
      ...(perfil.nombreNegocio ? { nombreNegocio: perfil.nombreNegocio } : {}),
    },
  };
}

function detectarBloqueos(): GestorBloqueos | null {
  if (typeof navigator === 'undefined' || !navigator.locks) return null;
  const locks = navigator.locks;
  return {
    // El bloqueo se mantiene hasta que `callback` termina; el resultado sale por la promesa nueva.
    request: <T>(nombre: string, callback: () => Promise<T>) =>
      new Promise<T>((resolver, rechazar) => {
        locks
          .request(nombre, () => callback().then(resolver, rechazar))
          .catch(rechazar);
      }),
  };
}

function cabeceraBearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

/**
 * Servicios de sesión, equipo y PIN contra el contrato oficial de la API.
 *
 * Los tokens de la cuenta y del equipo viven solo en variables de esta función, en memoria.
 * Los refrescos viajan en cookies `HttpOnly` que maneja el servidor; nada se guarda en
 * `localStorage`, `sessionStorage` ni se escribe en registros.
 */
export function crearServiciosReales(opciones: OpcionesServiciosReales = {}): ServiciosReales {
  const cliente = opciones.cliente ?? api;
  const generarUuid = opciones.generarUuid ?? (() => crypto.randomUUID());
  const obtenerBloqueos = () =>
    opciones.bloqueos === undefined ? detectarBloqueos() : opciones.bloqueos;

  let credencialCuenta: Credencial | null = null;
  let credencialEquipo: Credencial | null = null;
  let generacionCuenta = 0;
  let intentoVinculacion: { cajaId: string; clave: string } | null = null;

  /**
   * Un solo refresco a la vez por pestaña y, entre pestañas, por turnos.
   * `olvidar` suelta el refresco en curso para que el siguiente pedido no lo comparta.
   */
  function crearRefrescador<T>(nombreBloqueo: string, ejecutar: () => Promise<T>) {
    let enVuelo: Promise<T> | null = null;
    return {
      iniciar: (): Promise<T> => {
        if (enVuelo) return enVuelo;
        const bloqueos = obtenerBloqueos();
        const promesa: Promise<T> = (
          bloqueos ? bloqueos.request(nombreBloqueo, ejecutar) : ejecutar()
        ).finally(() => {
          if (enVuelo === promesa) enVuelo = null;
        });
        enVuelo = promesa;
        return promesa;
      },
      olvidar: () => {
        enVuelo = null;
      },
    };
  }

  const refrescadorCuenta = crearRefrescador(
    BLOQUEO_REFRESCO_CUENTA,
    async (): Promise<Resultado<Sesion | null>> => {
      const generacion = generacionCuenta;
      const res = await llamar(() => cliente.POST('/api/v1/auth/refrescar'));
      // Si mientras tanto la cuenta salió o ingresó de nuevo, esta respuesta llegó tarde: se ignora.
      if (generacion !== generacionCuenta) return { ok: true, datos: null };
      if (res.ok) {
        credencialCuenta = aCredencial(res.datos.tokenAcceso, res.datos.venceEn);
        return { ok: true, datos: convertirSesion(res.datos) };
      }
      if (!res.fallo.red && res.fallo.estado === 401 && res.fallo.codigo === 'NO_AUTENTICADO') {
        credencialCuenta = null;
        return { ok: true, datos: null };
      }
      return res;
    },
  );

  const refrescarCuenta = refrescadorCuenta.iniciar;

  /** Cierra la generación actual de la cuenta: ningún refresco anterior puede volver a escribir. */
  function reiniciarGeneracionCuenta(): void {
    generacionCuenta += 1;
    refrescadorCuenta.olvidar();
  }

  const refrescarEquipo = crearRefrescador(
    BLOQUEO_REFRESCO_EQUIPO,
    async (): Promise<Resultado<DispositivoVinculado | null>> => {
      const res = await llamar(() => cliente.POST('/api/v1/dispositivos/refrescar'));
      if (res.ok) {
        credencialEquipo = aCredencial(res.datos.tokenAcceso, res.datos.venceEn);
        return { ok: true, datos: convertirDispositivo(res.datos.dispositivo) };
      }
      if (!res.fallo.red && res.fallo.estado === 401 && res.fallo.codigo === 'NO_AUTENTICADO') {
        credencialEquipo = null;
        return { ok: true, datos: null };
      }
      return res;
    },
  ).iniciar;

  function convertirDispositivo(dispositivo: {
    id: string;
    nombreLocal: string;
    nombreCaja: string;
  }): DispositivoVinculado {
    return {
      id: dispositivo.id,
      nombreLocal: dispositivo.nombreLocal,
      nombreCaja: dispositivo.nombreCaja,
    };
  }

  /**
   * Ejecuta una petición con el token vigente. Si el token venció lo refresca antes de seguir,
   * y si el servidor lo rechaza con 401 lo refresca una vez y reintenta una vez.
   */
  function crearConToken(
    leer: () => Credencial | null,
    refrescar: () => Promise<Resultado<boolean>>,
  ) {
    const obtenerToken = async (forzar: boolean): Promise<Resultado<string>> => {
      const actual = leer();
      if (!forzar && estaVigente(actual)) return { ok: true, datos: actual.token };
      const refrescado = await refrescar();
      if (!refrescado.ok) return refrescado;
      const nuevo = leer();
      if (!refrescado.datos || nuevo === null) {
        return { ok: false, fallo: FALLO_DESCONOCIDO };
      }
      return { ok: true, datos: nuevo.token };
    };

    return async <D>(ejecutar: (token: string) => Promise<Resultado<D>>): Promise<Resultado<D>> => {
      const token = await obtenerToken(false);
      if (!token.ok) return token;
      const primero = await ejecutar(token.datos);
      const rechazado =
        !primero.ok &&
        !primero.fallo.red &&
        primero.fallo.estado === 401 &&
        primero.fallo.codigo !== 'DISPOSITIVO_REVOCADO';
      if (!rechazado) return primero;
      const nuevo = await obtenerToken(true);
      if (!nuevo.ok) return nuevo;
      return ejecutar(nuevo.datos);
    };
  }

  const conTokenCuenta = crearConToken(
    () => credencialCuenta,
    async () => {
      const res = await refrescarCuenta();
      return res.ok ? { ok: true, datos: res.datos !== null } : res;
    },
  );

  const conTokenEquipo = crearConToken(
    () => credencialEquipo,
    async () => {
      const res = await refrescarEquipo();
      return res.ok ? { ok: true, datos: res.datos !== null } : res;
    },
  );

  async function recorrerPaginas<E>(
    pedir: (cursor: string | undefined) => Promise<Resultado<Pagina<E>>>,
  ): Promise<Resultado<E[]>> {
    const todos: E[] = [];
    const cursoresVistos = new Set<string>();
    let cursor: string | undefined;
    for (;;) {
      const pagina = await pedir(cursor);
      if (!pagina.ok) return pagina;
      todos.push(...pagina.datos.elementos);
      const siguiente = pagina.datos.siguiente;
      if (siguiente === null) return { ok: true, datos: todos };
      if (cursoresVistos.has(siguiente)) return { ok: false, fallo: FALLO_DESCONOCIDO };
      cursoresVistos.add(siguiente);
      cursor = siguiente;
    }
  }

  const sesion: ServicioSesion = {
    async ingresar(correo: string, clave: string): Promise<ResultadoIngreso> {
      const res = await llamar(() => cliente.POST('/api/v1/auth/login', { body: { correo, clave } }));
      if (!res.ok) throw aErrorSesion(res.fallo);
      const resultado = res.datos;
      switch (resultado.tipo) {
        case 'sesion':
          reiniciarGeneracionCuenta();
          credencialCuenta = aCredencial(
            resultado.sesion.tokenAcceso,
            resultado.sesion.venceEn,
          );
          return { tipo: 'sesion', sesion: convertirSesion(resultado.sesion) };
        case 'segundo_factor':
          return { tipo: 'segundo_factor', desafio: resultado.desafio };
        case 'alta_segundo_factor':
          return {
            tipo: 'alta_segundo_factor',
            desafio: resultado.desafio,
            uriOtp: resultado.uriOtp,
          };
      }
    },

    async verificarSegundoFactor(desafio: string, codigo: string): Promise<Sesion> {
      const res = await llamar(() =>
        cliente.POST('/api/v1/auth/segundo-factor', { body: { desafio, codigo } }),
      );
      if (!res.ok) throw aErrorSesion(res.fallo);
      reiniciarGeneracionCuenta();
      credencialCuenta = aCredencial(res.datos.tokenAcceso, res.datos.venceEn);
      return convertirSesion(res.datos);
    },

    async refrescar(): Promise<Sesion | null> {
      const res = await refrescarCuenta();
      if (!res.ok) throw aErrorSesion(res.fallo);
      return res.datos;
    },

    async salir(): Promise<void> {
      reiniciarGeneracionCuenta();
      try {
        const res = await llamarSinContenido(() => cliente.POST('/api/v1/auth/salir'));
        if (!res.ok) throw aErrorSesion(res.fallo);
      } finally {
        reiniciarGeneracionCuenta();
        credencialCuenta = null;
      }
    },

    async pedirRecuperacion(correo: string): Promise<void> {
      const res = await llamarSinContenido(() =>
        cliente.POST('/api/v1/auth/recuperar', { body: { correo } }),
      );
      if (!res.ok) throw aErrorSesion(res.fallo);
    },

    async restablecerClave(token: string, claveNueva: string): Promise<void> {
      const res = await llamarSinContenido(() =>
        cliente.POST('/api/v1/auth/restablecer', { body: { token, clave: claveNueva } }),
      );
      if (!res.ok) throw aErrorSesion(res.fallo);
    },

    async aceptarInvitacion(token: string, nombre: string, claveNueva: string): Promise<void> {
      const res = await llamarSinContenido(() =>
        cliente.POST('/api/v1/auth/invitaciones/aceptar', {
          body: { token, nombre, clave: claveNueva },
        }),
      );
      if (!res.ok) throw aErrorSesion(res.fallo);
    },
  };

  const dispositivo: ServicioDispositivo = {
    async obtenerDispositivo(): Promise<DispositivoVinculado | null> {
      const res = await refrescarEquipo();
      if (!res.ok) throw aErrorPin(res.fallo);
      return res.datos;
    },

    async listarCajas(): Promise<CajaDisponible[]> {
      const res = await recorrerPaginas((cursor) =>
        conTokenCuenta((token) =>
          llamar(() =>
            cliente.GET('/api/v1/cajas', {
              params: { query: { cursor } },
              headers: cabeceraBearer(token),
            }),
          ),
        ),
      );
      if (!res.ok) throw aErrorPin(res.fallo);
      return res.datos.map((caja) => ({
        id: caja.id,
        nombreLocal: caja.nombreLocal,
        nombreCaja: caja.nombre,
      }));
    },

    async vincular(cajaId: string): Promise<DispositivoVinculado> {
      // Un reintento del mismo intento (tras un fallo de red o del servidor) reutiliza la clave.
      if (intentoVinculacion === null || intentoVinculacion.cajaId !== cajaId) {
        intentoVinculacion = { cajaId, clave: generarUuid() };
      }
      const clave = intentoVinculacion.clave;
      const res = await conTokenCuenta((token) =>
        llamar(() =>
          cliente.POST('/api/v1/dispositivos', {
            params: { header: { 'Idempotency-Key': clave } },
            body: { cajaId },
            headers: cabeceraBearer(token),
          }),
        ),
      );
      if (!res.ok) {
        const resultadoIncierto = res.fallo.red || res.fallo.estado >= 500;
        if (!resultadoIncierto) intentoVinculacion = null;
        throw aErrorPin(res.fallo);
      }
      intentoVinculacion = null;
      credencialEquipo = aCredencial(res.datos.tokenAcceso, res.datos.venceEn);
      return convertirDispositivo(res.datos.dispositivo);
    },

    async listarPersonas(): Promise<PersonaDispositivo[]> {
      const res = await recorrerPaginas((cursor) =>
        conTokenEquipo((token) =>
          llamar(() =>
            cliente.GET('/api/v1/dispositivos/personas', {
              params: { query: { cursor } },
              headers: cabeceraBearer(token),
            }),
          ),
        ),
      );
      if (!res.ok) throw aErrorPin(res.fallo);
      return res.datos.map((persona) => ({ id: persona.id, nombre: persona.nombre }));
    },

    async verificarPin(
      personaId: string,
      pin: string,
      accion: AccionSensible,
    ): Promise<ResultadoVerificacionPin> {
      const res = await conTokenEquipo((token) =>
        llamar(() =>
          cliente.POST('/api/v1/pin/verificar', {
            body: { personaId, pin, accion },
            headers: cabeceraBearer(token),
          }),
        ),
      );
      if (!res.ok) throw aErrorPin(res.fallo);
      return { tokenAccion: res.datos.tokenAccion, venceEn: res.datos.venceEn };
    },
  };

  return { sesion, dispositivo };
}
