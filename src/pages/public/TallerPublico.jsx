import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Calendar,
  Wrench,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import api, { getCsrfCookie } from '../../services/api';
import { enlaceLogin } from '../../services/authNavigation';
import { useAuth } from '../../context/AuthContext';

const DIAS_LABEL = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

const formatearDuracion = (min) => {
  if (!min) return 'A reserva de modelo';
  if (min < 60) return `${min} min`;
  const hrs = (min / 60).toFixed(min % 60 === 0 ? 0 : 1);
  return `${hrs} ${Number(hrs) === 1 ? 'hr' : 'hrs'}`;
};

const MAPA_DIAS_JS = [
  { key: 'domingo', label: 'Domingo' },     // 0
  { key: 'lunes', label: 'Lunes' },         // 1
  { key: 'martes', label: 'Martes' },       // 2
  { key: 'miercoles', label: 'Miércoles' }, // 3
  { key: 'jueves', label: 'Jueves' },       // 4
  { key: 'viernes', label: 'Viernes' },     // 5
  { key: 'sabado', label: 'Sábado' },       // 6
];

function validarDisponibilidadCita(fechaHoraStr, horarioAtencion) {
  if (!fechaHoraStr || !horarioAtencion || typeof horarioAtencion !== 'object') {
    return null;
  }

  const fechaObj = new Date(fechaHoraStr);
  if (Number.isNaN(fechaObj.getTime())) return null;

  const diaInfo = MAPA_DIAS_JS[fechaObj.getDay()];
  const configDia = horarioAtencion[diaInfo.key];

  // 1. Validar si el día está cerrado
  if (!configDia || !configDia.abierto) {
    return `El establecimiento permanece cerrado los días ${diaInfo.label}. Por favor selecciona otro día.`;
  }

  // 2. Validar que la hora elegida esté dentro del horario del taller
  const horaSeleccionada = fechaHoraStr.split('T')[1]?.slice(0, 5); // "HH:mm"
  const apertura = configDia.apertura || configDia.inicio || configDia.abre;
  const cierre = configDia.cierre || configDia.fin || configDia.cierra;

  if (horaSeleccionada && apertura && cierre) {
    if (horaSeleccionada < apertura || horaSeleccionada > cierre) {
      return `El horario de atención el ${diaInfo.label} es de ${apertura} a ${cierre}. Ajusta la hora de tu cita.`;
    }
  }

  return null;
}

export default function TallerPublico() {
  const { slug } = useParams();
  const { user, loading: authLoading } = useAuth();
  const loginUrl = enlaceLogin(`/t/${slug}`);
  const [taller, setTaller] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [citaEnviada, setCitaEnviada] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    telefono: '',
    servicio_id: '',
    fecha_programada: '',
    descripcion_problema: '',
  });

  // Validación reactiva de día cerrado y horario de atención
  const avisoHorario = validarDisponibilidadCita(
    form.fecha_programada,
    taller?.horario_atencion
  );

  useEffect(() => {
    setLoading(true);
    api
      .get(`/api/publico/${slug}`)
      .then(({ data }) => {
        setTaller(data.data ?? data);
      })
      .catch(() => setTaller(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const errorDisponibilidad = validarDisponibilidadCita(
      form.fecha_programada,
      taller?.horario_atencion
    );
    if (errorDisponibilidad) {
      setError(errorDisponibilidad);
      return;
    }

    if (!user) {
      setError('Inicia sesión para solicitar una cita.');
      return;
    }

    setEnviando(true);
    const payload = {
      telefono: form.telefono.trim() || user.telefono || null,
      servicio_id: form.servicio_id ? Number(form.servicio_id) : null,
      fecha_programada: new Date(form.fecha_programada).toISOString(),
      descripcion_problema: form.descripcion_problema.trim(),
    };

    try {
      await getCsrfCookie();
      const { data } = await api.post(`/api/publico/${slug}/citas`, payload);
      setCitaEnviada(data);
    } catch (err) {
      const errores = err.response?.data?.errors;
      const primerError = errores ? Object.values(errores)[0]?.[0] : null;
      setError(err.response?.status === 401 || err.response?.status === 419
        ? 'Tu sesión no está disponible. Inicia sesión nuevamente.'
        : primerError || err.response?.data?.message || 'No se pudo registrar la cita.');
    } finally {
      setEnviando(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!taller) {
    return <div className="min-h-screen p-8 text-center"><p>No se pudo consultar el taller.</p><Link to="/">Volver al directorio</Link></div>;
  }

  return (
    <div className="min-h-screen w-full bg-slate-50">
      {/* Cabecera pública */}
      <header className="bg-gradient-to-r from-slate-900 via-slate-800 to-brand-900 text-white">
        <div className="w-full px-4 sm:px-8 lg:px-12 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Explorar otros talleres</span>
          </Link>

          {user && (
            <Link
              to="/portal"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 transition"
            >
              <span>Mis reparaciones</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
          <div className="space-y-3 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Agendamiento en línea disponible
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight !text-white">
              {taller?.nombre}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {taller?.descripcion}
            </p>

            <div className="pt-2 flex flex-wrap gap-4 text-xs sm:text-sm text-slate-300">
              {taller?.direccion && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand-400 shrink-0" />
                  {taller.direccion}
                </span>
              )}
              {taller?.telefono && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-brand-400 shrink-0" />
                  {taller.telefono}
                </span>
              )}
              {taller?.correo && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-brand-400 shrink-0" />
                  {taller.correo}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Columna Izquierda: Catálogo de servicios y horarios */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Wrench className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold text-slate-900">Servicios y tarifas</h2>
            </div>

            {!taller?.servicios || taller.servicios.length === 0 ? (
              <p className="text-sm text-slate-500">
                Este taller realiza diagnósticos personalizados al recibir tu equipo.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {taller.servicios.map((srv) => (
                  <div key={srv.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{srv.nombre}</p>
                      {srv.descripcion && (
                        <p className="text-xs text-slate-500 mt-0.5">{srv.descripcion}</p>
                      )}
                      <p className="text-xs text-slate-400 mt-0.5">
                        Tiempo estimado: {formatearDuracion(srv.duracion_estimada_minutos)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {srv.precio_base !== null && srv.precio_base !== undefined ? (
                        <span className="text-sm font-bold text-brand-600">
                          Desde ${Number(srv.precio_base).toFixed(0)} MXN
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          Previa revisión
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {taller?.horario_atencion && (
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Clock className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-bold text-slate-900">Horarios de atención</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                {Object.entries(DIAS_LABEL).map(([key, label]) => {
                  const dia = taller.horario_atencion?.[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <span className="font-medium text-slate-700">{label}</span>
                      {dia?.abierto ? (
                        <span className="text-slate-600 font-medium">
                          {dia.inicio || dia.apertura} - {dia.fin || dia.cierre}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Cerrado</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Columna Derecha: Formulario de solicitud de cita */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm sticky top-6">
            {citaEnviada ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">¡Solicitud enviada!</h3>
                <p className="text-sm text-slate-600">
                  {citaEnviada.message || 'El taller revisará tu solicitud y confirmará tu horario.'}
                </p>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-1.5 text-slate-600">
                  <p>
                    <strong className="text-slate-800">Cliente:</strong> {user?.nombre}
                  </p>
                  <p>
                    <strong className="text-slate-800">Fecha solicitada:</strong>{' '}
                    {form.fecha_programada.replace('T', ' ')}
                  </p>
                  <p>
                    <strong className="text-slate-800">Estado:</strong> Pendiente de confirmación
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCitaEnviada(null);
                    setForm({
                      telefono: '',
                      servicio_id: '',
                      fecha_programada: '',
                      descripcion_problema: '',
                    });
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition cursor-pointer"
                >
                  Agendar otra cita
                </button>
              </div>
            ) : !user ? (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Agendar una cita</h2>
                <p className="text-sm text-slate-600">Inicia sesión o crea una cuenta para solicitar tu cita y recibir el folio de tu reparación.</p>
                <Link to={loginUrl} className="block text-center py-2.5 rounded-xl bg-brand-600 text-white font-semibold">Iniciar sesión</Link>
                <Link to={`/registro?next=${encodeURIComponent(`/t/${slug}`)}`} className="block text-center text-brand-600 font-semibold">Crear cuenta</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Calendar className="h-5 w-5 text-brand-600" />
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Agendar una cita</h2>
                    <p className="text-xs text-slate-500">La cita se vinculará a tu cuenta</p>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="font-semibold">{user.nombre}</p>
                  <p className="text-slate-600">{user.correo}</p>
                  <p className="text-xs text-slate-500">Recibirás el folio por correo cuando el taller genere tu orden.</p>
                  <Link to={loginUrl} className="text-xs text-brand-600">Usar otra cuenta</Link>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono / WhatsApp</label>
                  <input type="tel" name="telefono" value={form.telefono} onChange={handleChange}
                    placeholder={user.telefono || '461 123 4567'}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Servicio requerido
                  </label>
                  <select
                    name="servicio_id"
                    value={form.servicio_id}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-brand-600"
                  >
                    <option value="">Diagnóstico / No estoy seguro</option>
                    {taller?.servicios?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}{' '}
                        {s.precio_base !== null && s.precio_base !== undefined
                          ? `($${Number(s.precio_base).toFixed(0)})`
                          : '(Previa revisión)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha y hora preferida *
                  </label>
                  <input
                    type="datetime-local"
                    name="fecha_programada"
                    required
                    value={form.fecha_programada}
                    onChange={handleChange}
                    className={`w-full px-3.5 py-2 bg-white border rounded-xl text-sm text-slate-900 focus:outline-none ${
                      avisoHorario
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-slate-300 focus:border-brand-600'
                    }`}
                  />
                  {avisoHorario && (
                    <div className="mt-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{avisoHorario}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Equipo / Vehículo y descripción de la falla *
                  </label>
                  <textarea
                    name="descripcion_problema"
                    required
                    rows={3}
                    value={form.descripcion_problema}
                    onChange={handleChange}
                    placeholder="Ej. Laptop HP Pavilion 15 - No enciende al conectar el cargador..."
                    className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-brand-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviando || Boolean(avisoHorario)}
                  className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {enviando ? 'Enviando solicitud...' : 'Solicitar cita'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}