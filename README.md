<div align="center">



# 🔧 RepairHub — Frontend



**Plataforma multiempresa para talleres de reparación y centros de servicio técnico**



[![React](https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)

[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://frontend-final-boss.vercel.app)



[🌐 Ver Demo en Producción](https://frontend-final-boss.vercel.app) · [🐛 Reportar un Problema](https://github.com/Robel42-web/RepairHub-Frontend/issues)



</div>



---



## 📋 Descripción General



**RepairHub** es una aplicación web integral diseñada para digitalizar la operación de talleres de reparación y centros de servicio técnico (cómputo, telefonía, mecánica, electrónica y línea blanca).



El sistema opera bajo una **arquitectura multinegocio (multi-tenant)** que permite a un mismo administrador gestionar múltiples talleres de forma completamente aislada desde una sola cuenta, ofreciendo además un **portal público** donde los clientes pueden explorar establecimientos, agendar citas y dar seguimiento en tiempo real a sus órdenes de servicio.



---



## 🏗️ Arquitectura del Sistema



### 1. Arquitectura General y Proxy Inverso (Producción)



Para garantizar la persistencia de cookies `HttpOnly` de Laravel Sanctum y evitar conflictos de dominio cruzado durante la autenticación con Google OAuth, Vercel actúa como proxy inverso hacia la API en Render:



```text

+-------------------------------------------------------------------------+

|                        NAVEGADOR DEL USUARIO                            |

|                  https://frontend-final-boss.vercel.app                 |

+------------------------------------+------------------------------------+

                                     |

                                     v

+-------------------------------------------------------------------------+

|                       VERCEL (Frontend + Edge Proxy)                    |

|                                                                         |

|  • Rutas SPA (/, /login, /dashboard, /t/:slug) ───────► index.html      |

|  • /api/* y /sanctum/* ───────────────────────────────┐                 |

|  • /auth/google y /auth/google/callback ──────────────┼── (Rewrite)     |

+-------------------------------------------------------+-----------------+

                                                        |

                                                        v

+-------------------------------------------------------------------------+

|                     RENDER (Backend API - Laravel)                      |

|                  https://repairhub-api-1zjp.onrender.com                |

|                                                                         |

|  • Autenticación Sanctum (Cookies HttpOnly) & Socialite (Google OAuth)  |

|  • Middleware Multinegocio (Aislamiento por establecimiento_id)         |

|  • Controladores REST (Establecimientos, Citas, Órdenes, Clientes)     |

+------------------------------------+------------------------------------+

                                     |

                                     v

+-------------------------------------------------------------------------+

|                      SUPABASE (Base de Datos PostgreSQL)                |

|                                                                         |

|  [usuarios] ◄──► [usuario_establecimiento] ◄──► [establecimientos]      |

|                                                        │                |

|                       ┌────────────────────────────────┼───────┐        |

|                       ▼                                ▼       ▼        |

|                  [servicios]                        [citas] [ordenes]   |

+-------------------------------------------------------------------------+

```



### 2. Flujo Multinegocio y Ciclo Operativo



Cada petición dentro del panel administrativo envía el identificador del **establecimiento activo**, aislando la información y permitiendo dar de baja un taller individual (`SoftDeletes`) sin comprometer otros negocios asociados al usuario:



```text

  [Cliente Público] ──► Agenda cita en /t/:slug ──► [Cita: Pendiente]

                                                            │

                                                            ▼ (Gerente confirma)

  [Portal Rastreo]  ◄── Código RH-XXXX ◄─────────── [Orden de Servicio]

                                                            │

                                                            ▼

                                               Diagnóstico, evidencias y

                                               aprobación de cotización

```



---



## ✨ Características Principales



### 🌐 Portal Público (Clientes)

* **Directorio de Talleres:** Exploración de establecimientos activos con filtros por categoría y disponibilidad en tiempo real.

* **Perfil Público por Taller (`/t/:slug`):** Horarios de atención configurables, descripción de especialidades, contacto, ubicación y catálogo de servicios.

* **Agendamiento en Línea:** Formulario para solicitud de citas directamente desde la página pública del taller.

* **Rastreo de Órdenes:** Consulta del estado de reparación mediante código de seguimiento (ej. `RH-2026-084`) para revisar diagnósticos, evidencias y autorizar presupuestos.



### 🔐 Autenticación y Seguridad

* **Acceso Dual:** Inicio de sesión y registro con credenciales tradicionales o mediante **Google OAuth 2.0**.

* **Proxy Inverso en Producción:** Canalización de rutas `/api/*`, `/sanctum/*` y `/auth/google*` a través del dominio público de Vercel para garantizar la persistencia de cookies `HttpOnly`.



### 📊 Panel Administrativo Multinegocio (Dashboard)

* **Aislamiento por Establecimiento Activo:** Selector global que filtra métricas, citas, órdenes, clientes, servicios y técnicos según el taller seleccionado.

* **Resumen Operativo Dinámico:** Contadores reales (iniciando en `0` para talleres nuevos) de citas pendientes, órdenes en proceso y clientes registrados.

* **Flujo de Citas y Órdenes:** Confirmación de solicitudes y conversión directa de citas a órdenes de servicio.

* **Gestión Integral del Establecimiento:**

  * Registro de múltiples talleres bajo una misma cuenta.

  * Configuración personalizada de horarios de apertura y cierre por día.

  * Administración de catálogo de servicios (precios base y duración estimada).

  * Vinculación y desactivación de técnicos mediante correo registrado.

  * **Baja Segura de Taller Individual:** Eliminación lógica (`SoftDeletes`) únicamente del establecimiento activo mediante doble confirmación por nombre, sin afectar los demás negocios del usuario.



---



## 🛠️ Stack Tecnológico



| Capa | Tecnología | Propósito |

| :--- | :--- | :--- |

| **Librería UI** | React + Vite | Interfaz reactiva SPA de alto rendimiento |

| **Enrutamiento** | React Router DOM | Navegación pública y rutas protegidas del dashboard |

| **Estilos** | Tailwind CSS + Lucide Icons | Diseño responsivo, limpio y moderno |

| **Cliente HTTP** | Axios | Peticiones REST con `withCredentials: true` |

| **Backend API** | Laravel + Sanctum + Socialite | API RESTful, sesiones HttpOnly y Google OAuth |

| **Infraestructura** | Vercel + Render + Supabase | Hosting frontend con proxy, API y PostgreSQL |



---



## 📁 Estructura del Proyecto



```text

RepairHub-Frontend/

├── public/                        # Archivos estáticos públicos

├── src/

│   ├── components/                # Componentes reutilizables (AuthShowcase, etc.)

│   ├── context/                   # Estado global de autenticación (AuthContext)

│   ├── pages/

│   │   ├── auth/

│   │   │   ├── Login.jsx          # Inicio de sesión (Email/Password y Google OAuth)

│   │   │   └── Registro.jsx       # Registro de nuevos administradores

│   │   ├── dashboard/

│   │   │   ├── Resumen.jsx        # Métricas y resumen operativo del taller activo

│   │   │   ├── Establecimiento.jsx# Datos, horarios, servicios, técnicos y baja

│   │   │   ├── Citas.jsx          # Gestión de citas y conversión a órdenes

│   │   │   ├── Ordenes.jsx        # Control de órdenes de reparación

│   │   │   └── Clientes.jsx       # Directorio de clientes y equipos

│   │   └── public/                # Directorio público, perfil de taller y rastreo

│   ├── services/

│   │   └── api.js                 # Configuración centralizada de Axios

│   ├── App.jsx                    # Enrutador principal y estado multinegocio

│   └── main.jsx                   # Punto de entrada de React

├── index.html

├── package.json

├── vite.config.js                 # Configuración de servidor y proxy local

└── vercel.json                    # Reglas de rewrite y cabeceras para producción

```



---



## 🚀 Instalación y Ejecución Local



### Prerrequisitos

* **Node.js** `v18.0` o superior y **npm** `v9.0` o superior.

* Backend de **RepairHub (Laravel)** ejecutándose localmente (por defecto en `http://localhost:8000`) o apuntando a la instancia en Render mediante `vite.config.js`.



### Pasos de Instalación



1. **Clonar el repositorio**

   ```bash

   git clone https://github.com/Robel42-web/RepairHub-Frontend.git

   cd RepairHub-Frontend

   ```



2. **Instalar dependencias**

   ```bash

   npm install

   ```



3. **Verificar el proxy local (`vite.config.js`)**

   Asegúrate de que las rutas `/api`, `/sanctum` y `/auth` apunten a tu servidor local de Laravel (`http://127.0.0.1:8000`) o al entorno de pruebas.



4. **Levantar el servidor de desarrollo**

   ```bash

   npm run dev

   ```

   La aplicación estará disponible en `http://localhost:5173`.



5. **Compilar para producción**

   ```bash

   npm run build

   ```



---



## ⚙️ Configuración de Proxy en Producción (`vercel.json`)



Para mantener las cookies de sesión `HttpOnly` de Laravel Sanctum y el parámetro `state` de Google OAuth bajo el mismo dominio público de Vercel, `vercel.json` redirige internamente las peticiones hacia la API en Render:



| Ruta en Frontend (Vercel) | Destino en Backend (Render) | Caché |

| :--- | :--- | :--- |

| `/auth/google` | `https://repairhub-api-1zjp.onrender.com/auth/google` | `no-store` |

| `/auth/google/callback` | `https://repairhub-api-1zjp.onrender.com/auth/google/callback` | `no-store` |

| `/api/:path*` | `https://repairhub-api-1zjp.onrender.com/api/:path*` | Desactivado |

| `/sanctum/:path*` | `https://repairhub-api-1zjp.onrender.com/sanctum/:path*` | Desactivado |

| `/(.*)` | `/index.html` | SPA Fallback |



---



## 🔌 Endpoints Principales Consumidos



<details>

<summary><b>Ver listado completo de endpoints de la API</b></summary>

<br>



**Autenticación y Sesión**

* `GET /sanctum/csrf-cookie` — Inicializa el token CSRF.

* `POST /api/login` — Autenticación con correo y contraseña.

* `POST /api/registro` — Registro de cuenta nueva.

* `POST /api/logout` — Cierre de sesión activo.

* `GET /api/me` — Obtiene el perfil del usuario autenticado.

* `GET /auth/google` — Inicia el flujo de autenticación con Google.



**Gestión de Establecimientos**

* `GET /api/establecimientos` — Lista los talleres asociados al usuario.

* `POST /api/establecimientos` — Registra un nuevo establecimiento.

* `GET /api/establecimientos/{id}` — Obtiene el detalle del taller activo.

* `PUT /api/establecimientos/{id}` — Actualiza información general y horarios.

* `DELETE /api/establecimientos/{id}` — Da de baja únicamente el taller seleccionado.

* `GET / POST /api/establecimientos/{id}/servicios` — Consulta y crea servicios.

* `GET / POST /api/establecimientos/{id}/tecnicos` — Consulta y vincula técnicos.



</details>



---



<div align="center">

  Desarrollado por el equipo de <b>RepairHub</b>

</div>
