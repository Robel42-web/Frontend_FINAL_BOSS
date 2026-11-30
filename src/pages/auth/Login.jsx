import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthShowcase from '../../components/AuthShowcase';
import { destinoSeguro, destinoDespuesLogin, guardarDestinoOAuth, leerDestinoOAuth, borrarDestinoOAuth } from '../../services/authNavigation';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [params] = useSearchParams();
  const next = destinoSeguro(params.get('next')) || (params.get('error') === 'oauth' ? leerDestinoOAuth() : null);

  const [form, setForm] = useState({ correo: '', contrasena: '' });
  const [error, setError] = useState(params.get('error') === 'oauth' ? 'No se pudo completar el acceso con Google. Intenta nuevamente.' : '');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      borrarDestinoOAuth();
      navigate(await destinoDespuesLogin(next), { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Credenciales incorrectas o servidor no disponible.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    guardarDestinoOAuth(next);
    window.location.href = '/auth/google';
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-2 bg-white">
      {/* Columna Izquierda: Formulario */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-16 xl:px-24 bg-white">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-brand-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al directorio de talleres</span>
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <h1 className="text-3xl font-bold tracking-tight !text-slate-900">
            ¡Bienvenido de nuevo!
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {next?.startsWith('/seguimiento/') || next === '/portal' ? 'Inicia sesión para consultar tus reparaciones.' : 'Ingresa para consultar tus reparaciones o administrar tu taller.'}
          </p>

          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="h-5 w-5 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  name="correo"
                  required
                  value={form.correo}
                  onChange={handleChange}
                  placeholder="Ingresa tu correo electrónico"
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="h-5 w-5 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  name="contrasena"
                  required
                  value={form.contrasena}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:opacity-60 shadow-sm transition cursor-pointer"
            >
              {submitting ? 'Ingresando...' : 'Iniciar sesión'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-medium">
                  O continúa con
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="mt-5 w-full flex items-center justify-center gap-3 py-2.5 px-4 border border-slate-300 rounded-xl bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition cursor-pointer"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Continuar con Google
            </button>
          </div>

          <p className="mt-8 text-center text-sm text-slate-600">
            ¿Aún no tienes una cuenta?{' '}
            <Link
              to={next ? `/registro?next=${encodeURIComponent(next)}` : "/registro"}
              className="font-semibold text-brand-600 hover:text-brand-500"
            >
              Regístrate gratis
            </Link>
          </p>
        </div>

        <div />
      </div>

      {/* Columna Derecha Dinámica */}
      <AuthShowcase />
    </div>
  );
}