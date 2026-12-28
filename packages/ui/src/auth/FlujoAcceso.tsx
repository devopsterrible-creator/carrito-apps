import { useState, type ReactNode } from 'react';
import { Boton } from '../componentes';
import { AceptarInvitacion } from './AceptarInvitacion';
import { AltaSegundoFactor } from './AltaSegundoFactor';
import { Ingreso } from './Ingreso';
import { MarcoAcceso } from './MarcoAcceso';
import {
  MENSAJE_SERVICIO_NO_DISPONIBLE,
  MENSAJE_SIN_ACCESO,
  obtenerCodigoError,
  obtenerMensajeError,
} from './mensajes';
import { useSesion } from './ProveedorSesion';
import { RecuperarClave } from './RecuperarClave';
import { RestablecerClave } from './RestablecerClave';
import { useTokenFragmento } from './ruta';
import { SegundoFactor } from './SegundoFactor';
import type { PerfilUsuario } from './tipos';

type DesafioPendiente =
  | { tipo: 'segundo_factor'; desafio: string }
  | { tipo: 'alta_segundo_factor'; desafio: string; uriOtp: string };

export interface PantallaServicioNoDisponibleProps {
  tituloApp: string;
  franjaSuperior?: ReactNode;
  vidrio?: boolean;
}

export function PantallaServicioNoDisponible({
  tituloApp,
  franjaSuperior,
  vidrio = true,
}: PantallaServicioNoDisponibleProps) {
  return (
    <MarcoAcceso
      etiquetaApp={tituloApp}
      titulo={tituloApp}
      franjaSuperior={franjaSuperior}
      vidrio={vidrio}
    >
      <div
        role="alert"
        className="rounded-control border border-alerta bg-alerta-suave px-3 py-3 text-sm text-alerta"
      >
        {MENSAJE_SERVICIO_NO_DISPONIBLE}
      </div>
    </MarcoAcceso>
  );
}

export interface FlujoAccesoProps {
  tituloApp: string;
  ruta: string;
  navegar: (nuevaRuta: string, opciones?: { reemplazar?: boolean }) => void;
  permitirInvitacion?: boolean;
  tieneAcceso: (perfil: PerfilUsuario) => boolean;
  franjaSuperior?: ReactNode;
  children: ReactNode;
}

export function FlujoAcceso({
  tituloApp,
  ruta,
  navegar,
  permitirInvitacion = false,
  tieneAcceso,
  franjaSuperior,
  children,
}: FlujoAccesoProps) {
  const {
    estado,
    sesion,
    errorConexion,
    avisoIngreso,
    limpiarAvisoIngreso,
    ingresar,
    verificarSegundoFactor,
    refrescar,
    salir,
    pedirRecuperacion,
    restablecerClave,
    aceptarInvitacion,
  } = useSesion();

  const [desafioPendiente, setDesafioPendiente] = useState<DesafioPendiente | null>(null);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  const tokenEnlace = useTokenFragmento(ruta);

  const manejarIngresar = async (correo: string, clave: string) => {
    setAvisoLocal(null);
    limpiarAvisoIngreso();
    const resultado = await ingresar(correo, clave);
    if (resultado.tipo === 'segundo_factor') {
      setDesafioPendiente({ tipo: 'segundo_factor', desafio: resultado.desafio });
    } else if (resultado.tipo === 'alta_segundo_factor') {
      setDesafioPendiente({
        tipo: 'alta_segundo_factor',
        desafio: resultado.desafio,
        uriOtp: resultado.uriOtp,
      });
    } else {
      setDesafioPendiente(null);
    }
  };

  const volverAlIngreso = (mensaje?: string) => {
    setDesafioPendiente(null);
    if (mensaje) {
      setAvisoLocal(mensaje);
    }
    navegar('/', { reemplazar: true });
  };

  const manejarVerificar = async (desafio: string, codigo: string) => {
    try {
      await verificarSegundoFactor(desafio, codigo);
    } catch (error: unknown) {
      if (obtenerCodigoError(error) === 'desafio_vencido') {
        volverAlIngreso(obtenerMensajeError(error));
        return;
      }
      throw error;
    }
    setDesafioPendiente(null);
  };

  if (ruta === '/recuperar') {
    return (
      <RecuperarClave
        tituloApp={tituloApp}
        franjaSuperior={franjaSuperior}
        onPedirRecuperacion={pedirRecuperacion}
        onVolverIngreso={() => navegar('/')}
      />
    );
  }

  if (ruta === '/restablecer') {
    return (
      <RestablecerClave
        tituloApp={tituloApp}
        token={tokenEnlace}
        franjaSuperior={franjaSuperior}
        onRestablecer={restablecerClave}
        onIrRecuperar={() => navegar('/recuperar')}
        onCompletado={(mensaje) => volverAlIngreso(mensaje)}
      />
    );
  }

  if (permitirInvitacion && ruta === '/invitacion') {
    return (
      <AceptarInvitacion
        tituloApp={tituloApp}
        token={tokenEnlace}
        franjaSuperior={franjaSuperior}
        onAceptar={aceptarInvitacion}
        onVolverIngreso={(mensaje) => volverAlIngreso(mensaje)}
      />
    );
  }

  if (estado === 'cargando') {
    return (
      <MarcoAcceso
        etiquetaApp={tituloApp}
        titulo="Cargando…"
        subtitulo="Verificando tu sesión."
        franjaSuperior={franjaSuperior}
      >
        <p role="status" className="text-sm text-texto-secundario">
          Espera un momento…
        </p>
      </MarcoAcceso>
    );
  }

  if (estado === 'error_conexion') {
    return (
      <MarcoAcceso
        etiquetaApp={tituloApp}
        titulo="Sin conexión"
        franjaSuperior={franjaSuperior}
      >
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {errorConexion ?? 'No pudimos conectar con el servidor.'}
        </div>
        <Boton onClick={() => void refrescar()} className="w-full">
          Reintentar
        </Boton>
      </MarcoAcceso>
    );
  }

  if (estado === 'autenticado' && sesion) {
    if (!tieneAcceso(sesion.perfil)) {
      return (
        <MarcoAcceso
          etiquetaApp={tituloApp}
          titulo="Sin acceso"
          franjaSuperior={franjaSuperior}
        >
          <div
            role="alert"
            className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
          >
            {MENSAJE_SIN_ACCESO}
          </div>
          <Boton variante="secundario" onClick={() => void salir()} className="w-full">
            Cerrar sesión
          </Boton>
        </MarcoAcceso>
      );
    }

    return (
      <>
        {errorConexion ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-alerta bg-alerta-suave px-4 py-2 text-sm text-alerta"
          >
            <span>{errorConexion}</span>
            <Boton variante="secundario" tamano="sm" onClick={() => void refrescar()}>
              Reintentar
            </Boton>
          </div>
        ) : null}
        {children}
      </>
    );
  }

  if (desafioPendiente?.tipo === 'segundo_factor') {
    return (
      <SegundoFactor
        tituloApp={tituloApp}
        desafio={desafioPendiente.desafio}
        franjaSuperior={franjaSuperior}
        onVerificar={manejarVerificar}
        onCancelar={() => setDesafioPendiente(null)}
      />
    );
  }

  if (desafioPendiente?.tipo === 'alta_segundo_factor') {
    return (
      <AltaSegundoFactor
        tituloApp={tituloApp}
        desafio={desafioPendiente.desafio}
        uriOtp={desafioPendiente.uriOtp}
        franjaSuperior={franjaSuperior}
        onVerificar={manejarVerificar}
        onCancelar={() => setDesafioPendiente(null)}
      />
    );
  }

  return (
    <Ingreso
      tituloApp={tituloApp}
      aviso={avisoLocal ?? avisoIngreso}
      franjaSuperior={franjaSuperior}
      onIngresar={manejarIngresar}
      onIrRecuperar={() => navegar('/recuperar')}
    />
  );
}
