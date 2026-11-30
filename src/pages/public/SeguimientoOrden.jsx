import CotizacionPanel from '../../components/CotizacionPanel';
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, FileText, Image as ImageIcon, ShieldCheck, Wrench, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { enlaceLogin } from '../../services/authNavigation';

const ETAPAS = ['recibido', 'en_diagnostico', 'esperando_autorizacion', 'en_reparacion', 'en_pruebas', 'listo_entrega', 'entregado'];
const ETIQUETAS = { recibido: 'Recibido', en_diagnostico: 'En diagnóstico', esperando_autorizacion: 'Esperando autorización', en_reparacion: 'En reparación', en_pruebas: 'En pruebas', listo_entrega: 'Listo para entrega', entregado: 'Entregado', no_reparable: 'No reparable', cancelado: 'Cancelado' };
const etiqueta = estado => ETIQUETAS[estado] || estado || 'Sin estado';
const fecha = value => value ? new Date(value).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : 'Sin fecha';

function EvidenciaImagen({ evidencia, onAmpliar }) {
  const [src, setSrc] = useState(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let activo = true;
    let url;
    const ruta = evidencia.url_archivo;
    if (!/^\/api\/(?:portal\/ordenes\/\d+|establecimientos\/\d+\/ordenes\/\d+)\/evidencias\/\d+\/archivo$/.test(ruta || '')) return;
    api.get(ruta, { responseType: 'blob', signal: controller.signal }).then(({ data }) => {
      if (!activo) return;
      url = URL.createObjectURL(data);
      setSrc(url);
    }).catch(() => { if (activo) setFallo(true); });
    return () => { activo = false; controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [evidencia.url_archivo]);
  const descripcion = evidencia.descripcion || 'Evidencia de reparación';
  return <article className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
    {src && !fallo ? <button type="button" onClick={() => onAmpliar({ src, descripcion })} className="block w-full cursor-zoom-in"><img src={src} alt={descripcion} onError={() => setFallo(true)} className="h-48 w-full object-cover" /></button> : <div className="h-40 flex items-center justify-center text-sm text-slate-500">{fallo ? 'No se pudo cargar la imagen' : 'Cargando imagen...'}</div>}
    <p className="p-3 text-sm text-slate-700">{descripcion}</p>
  </article>;
}

export default function SeguimientoOrden({ vistaTaller = false }) {
  const { folio, establecimientoId, ordenId } = useParams();
  const { user, loading } = useAuth();
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [revision, setRevision] = useState(0);
  const [imagen, setImagen] = useState(null);
  const folioNormalizado = (folio || '').toUpperCase();
  const ruta = vistaTaller ? '/dashboard' : `/seguimiento/${folioNormalizado}`;
  const valido = vistaTaller ? /^\d+$/.test(establecimientoId || '') && /^\d+$/.test(ordenId || '') : /^[A-Z0-9-]{1,80}$/.test(folioNormalizado);
  const clave = `${user?.id || ''}:${vistaTaller ? `${establecimientoId}/${ordenId}` : folioNormalizado}`;
  useEffect(() => {
    if (loading || !user || !valido) return;
    let activo = true;
    const controller = new AbortController();
    const opciones = { signal: controller.signal };
    async function cargar() {
      try {
        if (vistaTaller) {
          const { data } = await api.get(`/api/establecimientos/${establecimientoId}/ordenes/${ordenId}/vista-cliente`, opciones);
          if (activo) setResultado({ clave, orden: data, seguimientos: data.seguimientos, evidencias: data.evidencias });
          return;
        }
        const { data: orden } = await api.get(`/api/portal/ordenes/folio/${encodeURIComponent(folioNormalizado)}`, opciones);
        const base = `/api/portal/ordenes/${orden.id}`;
        const [seguimientos, evidencias] = await Promise.all([api.get(`${base}/seguimientos`, opciones), api.get(`${base}/evidencias`, opciones)]);
        if (activo) setResultado({ clave, orden, seguimientos: seguimientos.data, evidencias: evidencias.data });
      } catch (err) {
        if (activo) setError({ clave, status: err.response?.status || 0 });
      }
    }
    cargar();
    return () => { activo = false; controller.abort(); };
  }, [user, loading, vistaTaller, establecimientoId, ordenId, folioNormalizado, valido, clave, revision]);

  if (loading) return <p className="p-8 text-center">Verificando sesión...</p>;
  if (!valido) return <div className="p-8 text-center"><p>Folio o identificador no válido.</p><Link to="/portal" className="text-brand-700">Volver a mis reparaciones</Link></div>;
  if (!user) return <Navigate to={enlaceLogin(ruta)} replace />;
  const actual = resultado?.clave === clave ? resultado : null;
  const fallo = error?.clave === clave ? error.status : null;
  const orden = actual?.orden;
  const indice = ETAPAS.indexOf(orden?.estado);
  const recargar = () => { setResultado(null); setError(null); setImagen(null); setRevision(n => n + 1); };

  return <main className="min-h-screen bg-slate-50">
    <header className="bg-slate-900 text-white px-6 py-8"><div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap justify-between gap-3 text-sm"><Link to={vistaTaller ? '/dashboard/ordenes' : '/portal'} className="inline-flex items-center gap-2"><ArrowLeft size={16} /> {vistaTaller ? 'Volver a órdenes del taller' : 'Mis reparaciones'}</Link><Link to="/">Inicio</Link></div>
      <p className="flex items-center gap-2 text-brand-300 text-sm"><ShieldCheck size={16} /> {vistaTaller ? 'Vista previa del cliente · personal autorizado' : 'Portal privado del cliente'}</p>
      <h1 className="text-3xl font-bold !text-white">Orden {orden?.folio || folioNormalizado || `#${ordenId}`}</h1>
    </div></header>
    <div className="max-w-4xl mx-auto px-5 py-8 space-y-6">
      {fallo !== null ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3" role="alert">
        <FileText className="mx-auto text-slate-400" size={32} /><h2 className="font-bold text-xl">{fallo === 401 ? 'La sesión expiró' : fallo === 404 || fallo === 403 ? 'Orden no disponible para esta cuenta' : 'No fue posible consultar la reparación'}</h2>
        <p className="text-sm text-slate-600">{fallo === 404 || fallo === 403 ? (vistaTaller ? 'Comprueba tus permisos y la asignación de la orden.' : 'Comprueba el folio y solicita al taller que vincule tu cuenta. No se puede confirmar la existencia de una orden ajena.') : 'Intenta nuevamente o inicia sesión si tu sesión expiró.'}</p>
        <div className="flex flex-wrap justify-center gap-3"><button onClick={recargar} className="bg-brand-600 text-white px-4 py-2 rounded-xl">Reintentar</button><Link to={enlaceLogin(ruta)} className="border rounded-xl px-4 py-2">Usar otra cuenta</Link><Link to="/portal" className="border rounded-xl px-4 py-2">Mis reparaciones</Link></div>
      </section> : !orden ? <p className="text-center text-slate-500">Consultando reparación...</p> : <>
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 font-semibold rounded-full px-3 py-2 text-sm"><Wrench size={16} /> {etiqueta(orden.estado)}</span><button onClick={recargar} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><RefreshCw size={16} /> Actualizar</button></div><h2 className="text-xl font-bold text-slate-900">{orden.equipo_nombre || 'Equipo en reparación'}</h2><p className="text-sm text-slate-500">{orden.establecimiento_nombre}</p><p className="text-sm text-slate-700"><strong>Problema reportado:</strong> {orden.problema_reportado}</p><div className="grid sm:grid-cols-3 gap-4 text-sm"><div><strong>Recepción</strong><p>{fecha(orden.fecha_ingreso)}</p></div><div><strong>Entrega estimada</strong><p>{fecha(orden.fecha_estimada)}</p></div><div><strong>Entrega real</strong><p>{fecha(orden.fecha_entrega)}</p></div></div></section>
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"><h2 className="font-bold">Proceso de reparación</h2>{indice >= 0 ? <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{ETAPAS.map((e,i) => <div key={e} className={`rounded-xl border px-3 py-2 text-xs ${i === indice ? 'bg-brand-50 border-brand-500 text-brand-700 font-bold' : 'border-slate-200 text-slate-500'}`}>{i+1}. {etiqueta(e)}{i === indice ? ' · Actual' : ''}</div>)}</div> : <p className="text-sm text-slate-600">Estado actual: {etiqueta(orden.estado)}.</p>}<p className="text-xs text-slate-500">La orden puede cambiar de estado según el diagnóstico del taller.</p></section>
        <CotizacionPanel key={`${clave}-${revision}`} base={vistaTaller ? `/api/establecimientos/${establecimientoId}/ordenes/${ordenId}` : `/api/portal/ordenes/${orden.id}`} estado={orden.estado} taller={vistaTaller} soloLectura={vistaTaller} onCambio={recargar} />
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"><h2 className="flex items-center gap-2 font-bold"><Clock size={18} /> Historial de avances</h2>{actual.seguimientos.length ? <ol className="border-l-2 border-brand-200 ml-2 pl-5 space-y-5">{actual.seguimientos.map(s => <li key={s.id}><p className="text-sm font-semibold text-brand-700">{etiqueta(s.estado)}</p><p className="text-sm text-slate-700 whitespace-pre-wrap">{s.descripcion}</p><time className="text-xs text-slate-500">{fecha(s.creado_en)}</time></li>)}</ol> : <p className="text-sm text-slate-500">No hay avances visibles todavía.</p>}</section>
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"><h2 className="flex items-center gap-2 font-bold"><ImageIcon size={18} /> Evidencias autorizadas</h2>{actual.evidencias.length ? <div className="grid sm:grid-cols-2 gap-4">{actual.evidencias.map(ev => <EvidenciaImagen key={`${clave}-${ev.id}-${revision}`} evidencia={ev} onAmpliar={setImagen} />)}</div> : <p className="text-sm text-slate-500">El taller aún no ha compartido fotografías.</p>}</section>
      </>}
    </div>
    {imagen && <div role="dialog" aria-modal="true" aria-label="Evidencia ampliada" className="fixed inset-0 z-50 bg-slate-900/85 flex flex-col items-center justify-center p-4" onClick={() => setImagen(null)}><img src={imagen.src} alt={imagen.descripcion} className="max-w-full max-h-[80vh] object-contain" /><button autoFocus type="button" onClick={() => setImagen(null)} className="mt-4 px-5 py-2 bg-white rounded-xl">Cerrar</button></div>}
  </main>;
}
