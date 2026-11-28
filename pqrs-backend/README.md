# PQRS Backend API

API REST del sistema PQRS (Peticiones, Quejas, Reclamos y Sugerencias) construida con Node.js, Express, Sequelize y MySQL.

## 🚀 Tecnologías

- **Node.js** v18+ / **Express** 4
- **Sequelize** (ORM) + **MySQL** / MariaDB
- **JWT** para autenticación
- **Zod** para validación de datos
- **Swagger** para documentación

## 🛠️ Instalación

1. `npm install`
2. Copiar `.env.example` a `.env` y configurar credenciales.
3. Ejecutar migraciones y seeds:
   ```bash
   npm run db:migrate      # Ajustes de tablas base (role_module_permission)
   npm run fix:seed        # Resetea contraseñas de admin/juan a 'admin123'
   npm run seed:manager    # Crea permisos del rol manager y usuario 'carlos' (carlos123)
   ```
4. Iniciar el servidor: `npm run dev`
5. Documentación Swagger: http://localhost:3000/api-docs

## 📚 Módulos y Permisos

La seguridad se basa en Roles. Un usuario hereda los permisos del rol activo que selecciona al iniciar sesión.

| Módulo | Permisos disponibles | Notas |
|---|---|---|
| Dashboard | view | — |
| Usuarios | view, create, edit, delete | Solo admin |
| Roles | view, create, edit, delete | Controla permisos |
| Perfiles | view, edit | `/profiles/me` es solo para el propio usuario |
| PQRS | view, create, edit, delete | `view` permite ver propios/asignados; admin y manager ven todos |
| Respuestas | usan permiso `PQRS` | Solo staff (admin/manager/asignado) puede crear `is_internal: true` |

La fuente de verdad es `role_module_permission(role_id, module_id, permission_id)`. El módulo `module_role_user` fue eliminado. Conteos resultantes tras los seeds: `role 1 → 21`, `role 2 → 3`, `role 3 → 3`.

## 🧪 Usuarios de Prueba (después de seeds)

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| admin | admin123 | admin | Todo el sistema |
| juan | admin123 | user | Dashboard, PQRS (crear, ver propios) |
| carlos | carlos123 | manager | Dashboard, PQRS (ver todos, editar/asignar) |

## 📌 Endpoints Principales

- **Auth**: `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/roles`, `/api/v1/auth/select-role`, `/api/v1/auth/permissions`
- **PQRS**: `/api/v1/pqrs` (CRUD), `/api/v1/pqrs/stats`, `/api/v1/pqrs/:id/status`, `/api/v1/pqrs/:id/assign`
- **Respuestas**: `/api/v1/pqrs/:id/responses`
- **Gestión**: `/api/v1/users`, `/api/v1/roles`, `/api/v1/modules`
- **Catálogos**: `/api/v1/catalogs/*`

Los endpoints de gestión requieren JWT + permiso de módulo. Excepciones: `/auth/login`, `/health` y `/auth/health` son públicos; `/auth/me`, `/auth/roles`, `/auth/select-role`, `/auth/permissions` y `/profiles/me` requieren solo JWT.

### Ajustes previos al frontend

- `GET /auth/permissions`: permisos del **rol activo** con `role_id`, `role_name`, `permissions` (agrupados por módulo) y `flat` (`["Dashboard.view","Usuarios.create",...]`) para `hasPermission(module, perm)` en React.
- `GET /pqrs/stats`: `total`, `by_status` (5 estados con `color` y `count`), `assigned_to_me` y `recent` (últimos 5). Admin/manager ven todo; el usuario regular solo lo propio/asignado. Registrada antes de `/pqrs/:id` para que Express no la capture como id.
- `status` normalizado a **string** en todos los endpoints de usuario (`/users`, `/users/:id`, `/auth/login`, `/auth/me`), con `status_id` al lado. Los roles también incluyen `status: "active"` y `status_id`.

### Reglas del módulo PQRS

- Radicado `PQRS-YYYY-NNNNN` autogenerado en servidor (transacción + índice único + reintento).
- Asignar pasa a `En Proceso`, salvo en estados finales (`Resuelta`, `Cerrada`, `Rechazada`).
- No se puede volver a `Radicada` desde un estado final.
- El creador solo elimina PQRS en `Radicada`; admin siempre.
- El ciudadano nunca ve ni crea notas internas (`is_internal: true`), aunque esté asignado a su propio caso.
- No se puede responder a un PQRS `Cerrada`.

## 🏁 Estado del Proyecto

- ✅ Paso 1: Cimientos (Config, Auth, Modelos)
- ✅ Paso 2: Seguridad (Usuarios, Roles, Permisos, Módulos, Perfiles)
- ✅ Paso 3: Módulo PQRS (CRUD, Asignación, Respuestas, Notas internas)
- ⬜ Paso 4: Frontend (React + Vite)

¡Backend finalizado! Listo para consumir desde React.
