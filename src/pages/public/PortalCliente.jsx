import { useEffect, useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { ArrowLeft, ClipboardList, LogOut, Search, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { enlaceLogin } from '../../services/authNavigation';

export default function PortalCliente() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [folio, setFolio] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (loading || !user) return;
    const controller = new AbortController();
    let activo = true;
    api.get('/api/portal/ordenes', { params: { page: pagina }, signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw new Error('Respuesta no válida');
        if (activo) setResultado({ ...data, usuarioId: user.id });
      })
      .catch(err => {
        if (!activo) return;
        if (err.response?.status === 401) navigate(enlaceLogin('/portal'), { replace: true });
        else setError('No fue posible consultar tus reparaciones. Intenta nuevamente.');
      });
    return () => { activo = false; controller.abort(); };
  }, [user, loading, pagina, revision, navigate]);

  if (loading) return <p className="p-8 text-center">Verificando sesión...</p>;
  if (!user) return <Navigate to={enlaceLogin('/portal')} replace />;

  const respuestaActual = resultado?.usuarioId === user.id ? resultado : null;
  const ordenes = respuestaActual?.data || [];
  const cambiarPagina = n => { setResultado(null); setError(''); setPagina(n); };
  const actualizar = () => { setResultado(null); setError(''); setRevision(v => v + 1); };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white px-5 py-7">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link to="/" className="inline-flex items-center gap-2"><ArrowLeft size={16} /> Directorio de talleres</Link>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/dashboard" className="inline-flex items-center gap-2"><Store size={16} /> Administrar taller</Link>
              <button onClick={async () => { await logout(); navigate('/', { replace: true }); }} className="inline-flex items-center gap-2"><LogOut size={16} /> Cerrar sesión</button>
            </div>
          </div>
          <h1 className="text-3xl font-bold !text-white">Mis reparaciones</h1>
          <p className="text-slate-300">Hola, {user.nombre}. Consulta tus órdenes y sus avances.</p>
        </div>
      </header>
      <div className="max-w-5xl mx-auto px-5 py-8 space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-bold text-slate-900">Mi cuenta de cliente</h2>
          <p className="text-sm text-slate-600 break-all">Correo: {user.correo} · ID de cuenta: <strong>{user.id}</strong></p>
          <p className="text-xs text-slate-500">Si aún no ves tus órdenes, muestra estos datos al taller para que verifique tu identidad y vincule tu cuenta. Nunca compartas tu contraseña.</p>
        </section>
        <form onSubmit={e => { e.preventDefault(); const valor = folio.trim().toUpperCase(); if (/^[A-Z0-9-]{1,80}$/.test(valor)) navigate(`/seguimiento/${valor}`); }} className="flex flex-col sm:flex-row gap-2">
          <input aria-label="Folio de reparación" placeholder="Ej. RH-261129-ABC234" value={folio} onChange={e => setFolio(e.target.value)} required maxLength={80} pattern="[A-Za-z0-9-]+" className="flex-1 bg-white rounded-xl border border-slate-300 px-4 py-3 text-sm" />
          <button className="bg-brand-600 text-white rounded-xl px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"><Search size={16} /> Buscar por folio</button>
        </form>
        <div className="flex items-center justify-between gap-3"><h2 className="font-bold text-xl text-slate-900">Historial de reparaciones</h2><button onClick={actualizar} className="text-brand-700 text-sm font-semibold">Actualizar</button></div>
        {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error}</div> : !respuestaActual ? <p className="text-slate-500">Cargando órdenes...</p> : ordenes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2"><ClipboardList className="mx-auto text-slate-400" size={32} /><h3 className="font-bold">No hay reparaciones en esta página</h3><p className="text-sm text-slate-500">Si ya dejaste tu equipo, solicita al taller que vincule tu cuenta. Si acabas de ser vinculado, pulsa Actualizar.</p></div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">{ordenes.map(o => <Link key={o.id} to={`/seguimiento/${encodeURIComponent(o.folio)}`} className="block rounded-2xl border border-slate-200 bg-white p-5 space-y-3 hover:border-brand-500 transition">
            <div className="flex flex-wrap justify-between gap-2"><strong className="text-brand-700">{o.folio}</strong><span className="bg-brand-50 text-brand-700 text-xs font-semibold rounded-full px-3 py-1">{o.estado?.replace(/_/g, ' ')}</span></div>
            <h3 className="font-bold text-slate-900">{o.equipo_nombre || 'Equipo en reparación'}</h3><p className="text-sm text-slate-600">{o.establecimiento_nombre || 'Establecimiento'}</p><p className="text-sm text-slate-500 line-clamp-2">{o.problema_reportado}</p><p className="text-sm font-semibold text-brand-700">Ver seguimiento →</p>
          </Link>)}</div>
        )}
        {respuestaActual && <div className="flex justify-between items-center gap-3 text-sm"><button disabled={pagina <= 1} onClick={() => cambiarPagina(pagina - 1)} className="border rounded-xl px-4 py-2 disabled:opacity-40">Anterior</button><span>Página {respuestaActual.current_page} de {respuestaActual.last_page} · {respuestaActual.total} órdenes</span><button disabled={pagina >= respuestaActual.last_page} onClick={() => cambiarPagina(pagina + 1)} className="border rounded-xl px-4 py-2 disabled:opacity-40">Siguiente</button></div>}
      </div>
    </main>
  );
}
