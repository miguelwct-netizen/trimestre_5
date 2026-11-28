// src/config/swagger.js
const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const idParam = (name = 'id') => ({
  name, in: 'path', required: true, schema: { type: 'integer' },
});

const okResponse = (description = 'OK') => ({
  200: { description, content: { 'application/json': { schema: { type: 'object' } } } },
  401: { description: 'No autorizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
  403: { description: 'Acceso denegado', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
});

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'PQRS API',
      version: '1.0.0',
      description:
        'API REST del sistema PQRS. Autenticación JWT con modelo de rol activo ' +
        '(el JWT lleva user_id + user_role_id; el usuario puede cambiar de rol con /auth/select-role). ' +
        'Permisos otorgados a nivel de Rol (RoleModulePermission). ' +
        'Flujo completo de PQRS con respuestas públicas y notas internas.',
    },
    servers: [
      { url: `${env.SWAGGER_SERVER_URL}${env.API_PREFIX}`, description: 'Servidor local' },
    ],
    tags: [
      { name: 'Auth', description: 'Autenticación y selección de rol' },
      { name: 'Catálogos', description: 'Datos maestros y de solo lectura' },
      { name: 'Roles', description: 'Gestión de roles y permisos del sistema' },
      { name: 'Usuarios', description: 'Gestión de cuentas y perfiles' },
      { name: 'Perfiles', description: 'Datos personales de los usuarios' },
      { name: 'Módulos', description: 'CRUD de módulos del sistema' },
      { name: 'PQRS', description: 'Radicación y gestión de solicitudes' },
      { name: 'Respuestas', description: 'Hilo de conversación y notas internas' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Acceso denegado...' },
            errors: { type: 'object', nullable: true },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', example: 'admin' },
            password: { type: 'string', example: 'admin123' },
          },
        },
        UserBasic: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 9 },
            username: { type: 'string', example: 'admin' },
            email: { type: 'string', example: 'admin@pqrs.local' },
          },
        },
        RoleBasic: {
          type: 'object',
          properties: {
            user_role_id: { type: 'integer', example: 1 },
            role_id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'admin' },
            description: { type: 'string', example: 'Administrador del Sistema' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Login exitoso' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string' },
                user: { $ref: '#/components/schemas/UserBasic' },
                activeRole: { $ref: '#/components/schemas/RoleBasic' },
                availableRoles: {
                  type: 'array', items: { $ref: '#/components/schemas/RoleBasic' },
                },
              },
            },
          },
        },
        PqrsCreateRequest: {
          type: 'object',
          required: ['pqrs_type_id', 'subject', 'description'],
          properties: {
            pqrs_type_id: { type: 'integer', example: 1 },
            subject: { type: 'string', example: 'Falla en el sistema' },
            description: { type: 'string', example: 'Detalle del problema...' },
          },
        },
        StatusChangeRequest: {
          type: 'object',
          required: ['pqrs_status_id'],
          properties: {
            pqrs_status_id: { type: 'integer', example: 2 },
            comment: { type: 'string', example: 'Nota de auditoría (opcional)' },
          },
        },
        AssignRequest: {
          type: 'object',
          required: ['assigned_to'],
          properties: {
            assigned_to: { type: 'integer', example: 9 },
          },
        },
        ResponseCreateRequest: {
          type: 'object',
          required: ['message'],
          properties: {
            message: { type: 'string', example: 'Aquí está mi respuesta' },
            is_internal: { type: 'boolean', example: false },
          },
        },
        PermissionsData: {
          type: 'object',
          properties: {
            role_id: { type: 'integer', example: 1 },
            role_name: { type: 'string', example: 'admin' },
            user_role_id: { type: 'integer', example: 1 },
            permissions: {
              type: 'array',
              description: 'Permisos agrupados por módulo',
              items: {
                type: 'object',
                properties: {
                  module: { type: 'string', example: 'Usuarios' },
                  permissions: { type: 'array', items: { type: 'string' }, example: ['view', 'create', 'edit', 'delete'] },
                },
              },
            },
            flat: {
              type: 'array',
              description: 'Claves Modulo.permiso para hasPermission(module, perm)',
              items: { type: 'string' },
              example: ['Dashboard.view', 'Usuarios.create'],
            },
          },
        },
        PqrsStatsData: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 12 },
            by_status: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'Radicada' },
                  color: { type: 'string', example: 'secondary' },
                  count: { type: 'integer', example: 5 },
                },
              },
            },
            assigned_to_me: { type: 'integer', example: 2 },
            recent: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      // ================= AUTH =================
      '/health': {
        get: { tags: ['Auth'], summary: 'Health check global (DB incluida)', security: [], responses: okResponse('API operativa') },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Iniciar sesión',
          security: [],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
          responses: {
            200: { description: 'Login exitoso', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } },
            401: { description: 'Credenciales inválidas' },
          },
        },
      },
      '/auth/me': {
        get: { tags: ['Auth'], summary: 'Perfil del usuario autenticado', responses: okResponse() },
      },
      '/auth/roles': {
        get: { tags: ['Auth'], summary: 'Roles activos del usuario autenticado', responses: okResponse() },
      },
      '/auth/permissions': {
        get: {
          tags: ['Auth'],
          summary: 'Permisos del rol activo (agrupados por módulo + flat)',
          description: 'El array `flat` contiene claves `Modulo.permiso` para usar con hasPermission(module, perm).',
          responses: {
            200: { description: 'Permisos del rol activo', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: { $ref: '#/components/schemas/PermissionsData' } } } } } },
            401: { description: 'El rol activo del token ya no es válido' },
          },
        },
      },
      '/auth/select-role': {
        post: {
          tags: ['Auth'],
          summary: 'Cambiar rol activo y reemitir JWT',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['user_role_id'], properties: { user_role_id: { type: 'integer', example: 1 } } } } } },
          responses: okResponse('Rol actualizado'),
        },
      },
      '/auth/health': {
        get: { tags: ['Auth'], summary: 'Health del router de auth', security: [], responses: okResponse('Router operativo') },
      },

      // ================= CATÁLOGOS =================
      '/catalogs/permissions': { get: { tags: ['Catálogos'], summary: 'Listar permisos', responses: okResponse('Permisos') } },
      '/catalogs/modules': { get: { tags: ['Catálogos'], summary: 'Listar módulos (solo lectura)', responses: okResponse('Módulos') } },
      '/catalogs/user-status': { get: { tags: ['Catálogos'], summary: 'Estados de usuario', responses: okResponse('Estados de usuario') } },
      '/catalogs/document-types': { get: { tags: ['Catálogos'], summary: 'Tipos de documento', responses: okResponse('Tipos de documento') } },
      '/catalogs/pqrs-types': { get: { tags: ['Catálogos'], summary: 'Tipos de PQRS', responses: okResponse('Tipos de PQRS') } },
      '/catalogs/pqrs-status': { get: { tags: ['Catálogos'], summary: 'Estados de PQRS', responses: okResponse('Estados de PQRS') } },

      // ================= ROLES =================
      '/roles': {
        get: { tags: ['Roles'], summary: 'Listar roles', responses: okResponse('Roles') },
        post: { tags: ['Roles'], summary: 'Crear rol', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' }, description: { type: 'string' } } } } } }, responses: { 201: { description: 'Creado' }, 403: { description: 'Acceso denegado' } } },
      },
      '/roles/{id}': {
        get: { tags: ['Roles'], summary: 'Detalle de rol', parameters: [idParam()], responses: okResponse() },
        put: { tags: ['Roles'], summary: 'Editar rol', parameters: [idParam()], responses: okResponse() },
        delete: { tags: ['Roles'], summary: 'Eliminar rol', parameters: [idParam()], responses: okResponse() },
      },
      '/roles/{id}/permissions': {
        get: { tags: ['Roles'], summary: 'Matriz de permisos del rol', parameters: [idParam()], responses: okResponse() },
        post: { tags: ['Roles'], summary: 'Asignar permiso (módulo + permiso)', parameters: [idParam()], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { module_id: { type: 'integer' }, permission_id: { type: 'integer' } } } } } }, responses: { 201: { description: 'Creado' } } },
      },
      '/roles/{id}/permissions/{rmpId}': {
        delete: { tags: ['Roles'], summary: 'Revocar permiso', parameters: [idParam(), idParam('rmpId')], responses: okResponse() },
      },

      // ================= USUARIOS =================
      '/users': {
        get: { tags: ['Usuarios'], summary: 'Listar usuarios', responses: okResponse('Usuarios') },
        post: { tags: ['Usuarios'], summary: 'Crear usuario (con perfil y rol)', requestBody: { content: { 'application/json': { schema: { type: 'object' } } } }, responses: { 201: { description: 'Creado' } } },
      },
      '/users/{id}': {
        get: { tags: ['Usuarios'], summary: 'Detalle de usuario', parameters: [idParam()], responses: okResponse() },
        put: { tags: ['Usuarios'], summary: 'Editar usuario', parameters: [idParam()], responses: okResponse() },
        delete: { tags: ['Usuarios'], summary: 'Eliminar usuario', parameters: [idParam()], responses: okResponse() },
      },
      '/users/{id}/status': { patch: { tags: ['Usuarios'], summary: 'Cambiar estado de usuario', parameters: [idParam()], responses: okResponse() } },
      '/users/{id}/password': { patch: { tags: ['Usuarios'], summary: 'Cambiar contraseña (reset admin)', parameters: [idParam()], responses: okResponse() } },
      '/users/{id}/roles': {
        get: { tags: ['Usuarios'], summary: 'Roles del usuario', parameters: [idParam()], responses: okResponse() },
        post: { tags: ['Usuarios'], summary: 'Asignar rol', parameters: [idParam()], responses: { 201: { description: 'Creado' } } },
      },
      '/users/{id}/roles/{urId}': { delete: { tags: ['Usuarios'], summary: 'Revocar rol', parameters: [idParam(), idParam('urId')], responses: okResponse() } },
      '/users/{id}/profile': {
        get: { tags: ['Perfiles'], summary: 'Perfil del usuario', parameters: [idParam()], responses: okResponse() },
        put: { tags: ['Perfiles'], summary: 'Editar perfil del usuario', parameters: [idParam()], responses: okResponse() },
      },

      // ================= PERFILES =================
      '/profiles': { get: { tags: ['Perfiles'], summary: 'Listar perfiles', responses: okResponse('Perfiles') } },
      '/profiles/me': {
        get: { tags: ['Perfiles'], summary: 'Mi perfil (solo autenticado)', responses: okResponse('Mi perfil') },
        put: { tags: ['Perfiles'], summary: 'Editar mi perfil (solo autenticado)', responses: okResponse() },
      },
      '/profiles/{id}': { get: { tags: ['Perfiles'], summary: 'Detalle de perfil', parameters: [idParam()], responses: okResponse() } },

      // ================= MÓDULOS =================
      '/modules': {
        get: { tags: ['Módulos'], summary: 'Listar módulos (con conteos)', responses: okResponse('Módulos') },
        post: { tags: ['Módulos'], summary: 'Crear módulo', responses: { 201: { description: 'Creado' } } },
      },
      '/modules/{id}': {
        get: { tags: ['Módulos'], summary: 'Detalle de módulo', parameters: [idParam()], responses: okResponse() },
        put: { tags: ['Módulos'], summary: 'Editar módulo', parameters: [idParam()], responses: okResponse() },
        delete: { tags: ['Módulos'], summary: 'Eliminar módulo', parameters: [idParam()], responses: okResponse() },
      },

      // ================= PQRS =================
      '/pqrs': {
        get: {
          tags: ['PQRS'],
          summary: 'Listar PQRS (paginado, filtrado y según visibilidad)',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            { name: 'q', in: 'query', schema: { type: 'string' } },
            { name: 'pqrs_status_id', in: 'query', schema: { type: 'integer' } },
            { name: 'pqrs_type_id', in: 'query', schema: { type: 'integer' } },
            { name: 'assigned_to', in: 'query', schema: { type: 'integer' } },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['created_at', 'updated_at', 'tracking_number'], default: 'created_at' } },
            { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'], default: 'DESC' } },
          ],
          responses: okResponse('Listado de PQRS'),
        },
        post: {
          tags: ['PQRS'],
          summary: 'Radicar PQRS (tracking autogenerado)',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PqrsCreateRequest' } } } },
          responses: { 201: { description: 'Creado' }, 400: { description: 'Tipo inválido' } },
        },
      },
      '/pqrs/stats': {
        get: {
          tags: ['PQRS'],
          summary: 'Estadísticas del dashboard (según rol activo)',
          description: 'Admin y manager ven todos los PQRS; los usuarios regulares solo los propios/asignados.',
          responses: {
            200: { description: 'Estadísticas PQRS', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: { $ref: '#/components/schemas/PqrsStatsData' } } } } } },
            403: { description: 'Acceso denegado' },
          },
        },
      },
      '/pqrs/{id}': {
        get: { tags: ['PQRS'], summary: 'Detalle de PQRS', parameters: [idParam()], responses: { 200: { description: 'OK' }, 403: { description: 'Sin visibilidad sobre este PQRS' }, 404: { description: 'PQRS no encontrado' } } },
        delete: { tags: ['PQRS'], summary: 'Eliminar PQRS', parameters: [idParam()], responses: { 200: { description: 'OK' }, 403: { description: 'No tienes permiso' }, 409: { description: 'Solo en estado Radicada (creador)' } } },
      },
      '/pqrs/{id}/status': {
        patch: {
          tags: ['PQRS'],
          summary: 'Cambiar estado (no se puede volver a Radicada desde 3/4/5)',
          parameters: [idParam()],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StatusChangeRequest' } } } },
          responses: { 200: { description: 'OK' }, 400: { description: 'Estado no válido' }, 409: { description: 'Transición no permitida' } },
        },
      },
      '/pqrs/{id}/assign': {
        patch: {
          tags: ['PQRS'],
          summary: 'Asignar funcionario (pasa a En Proceso si no está en 3/4/5)',
          parameters: [idParam()],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AssignRequest' } } } },
          responses: { 200: { description: 'OK' }, 400: { description: 'Usuario no existe' } },
        },
      },

      // ================= RESPUESTAS =================
      '/pqrs/{id}/responses': {
        get: {
          tags: ['Respuestas'],
          summary: 'Hilo de respuestas (el ciudadano nunca ve notas internas)',
          parameters: [idParam()],
          responses: { 200: { description: 'OK' }, 403: { description: 'No participa en este PQRS' }, 404: { description: 'PQRS no encontrado' } },
        },
        post: {
          tags: ['Respuestas'],
          summary: 'Crear respuesta o nota interna',
          parameters: [idParam()],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ResponseCreateRequest' } } } },
          responses: { 201: { description: 'Creado' }, 403: { description: 'Solo staff puede crear notas internas' }, 409: { description: 'PQRS cerrado' } },
        },
      },
    },
  },
  apis: [], // Los paths se definen manualmente; no se leen comentarios JSDoc
};

module.exports = swaggerJsdoc(options);
