import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ClipboardList, Calendar, Users, Clock, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export default function Resumen({ negocioActivo: negocioProp }) {
  const outlet = useOutletContext() || {};
  const negocioActivo = negocioProp ?? outlet.negocioActivo ?? null;

  const [conteos, setConteos] = useState({
    ordenesActivas: 0,
    citasPorConfirmar: 0,
    cotizacionesPendientes: 0,
    clientesRegistrados: 0,
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    const cargarEstadisticas = async () => {
      if (!negocioActivo?.id) {
        setConteos({
          ordenesActivas: 0,
          citasPorConfirmar: 0,
          cotizacionesPendientes: 0,
          clientesRegistrados: 0,
        });
        setCargando(false);
        return;
      }

      setCargando(true);
      try {
        const id = negocioActivo.id;
        const [resOrd, resCitas, resCli] = await Promise.allSettled([
          api.get(`/api/establecimientos/${id}/ordenes`),
          api.get(`/api/establecimientos/${id}/citas`),
          api.get(`/api/establecimientos/${id}/clientes`),
        ]);

        const ordenes =
          resOrd.status === 'fulfilled' && Array.isArray(resOrd.value?.data)
            ? resOrd.value.data
            : [];
        const citas =
          resCitas.status === 'fulfilled' && Array.isArray(resCitas.value?.data)
            ? resCitas.value.data
            : [];
        const clientes =
          resCli.status === 'fulfilled' && Array.isArray(resCli.value?.data)
            ? resCli.value.data
            : [];

        const ordenesActivas = ordenes.filter(
          (o) => !['entregado', 'no_reparable', 'cancelado'].includes(o.estado)
        ).length;

        const cotizacionesPendientes = ordenes.filter(
          (o) => o.estado === 'esperando_autorizacion'
        ).length;

        const citasPorConfirmar = citas.filter(
          (c) => c.estado === 'pendiente'
        ).length;

        if (activo) {
          setConteos({
            ordenesActivas,
            citasPorConfirmar,
            cotizacionesPendientes,
            clientesRegistrados: clientes.length,
          });
        }
      } catch (error) {
        console.error('Error al cargar estadísticas del resumen:', error);
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarEstadisticas();
    return () => {
      activo = false;
    };
  }, [negocioActivo?.id]);

  const stats = [
    {
      label: 'Órdenes activas',
      value: cargando ? '...' : conteos.ordenesActivas,
      icon: ClipboardList,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Citas por confirmar',
      value: cargando ? '...' : conteos.citasPorConfirmar,
      icon: Calendar,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Cotizaciones pendientes',
      value: cargando ? '...' : conteos.cotizacionesPendientes,
      icon: Clock,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Clientes registrados',
      value: cargando ? '...' : conteos.clientesRegistrados,
      icon: Users,
      color: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Bienvenido a {negocioActivo?.nombre || 'RepairHub'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Resumen operativo de reparaciones, citas y seguimiento del establecimiento.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4"
            >
              <div className={`p-3 rounded-xl ${item.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{item.value}</p>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Configura los datos y horarios de tu taller
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Personaliza el enlace público <code className="text-blue-600 font-medium">/t/{negocioActivo?.slug}</code> para recibir solicitudes de cita.
          </p>
        </div>
        <Link
          to="/dashboard/establecimiento"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shrink-0"
        >
          <span>Ir a mi establecimiento</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}