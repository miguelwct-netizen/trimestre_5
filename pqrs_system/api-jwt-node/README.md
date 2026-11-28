# API REST de Tareas con JWT — Node.js + Express

Implementación del taller **"JWT, APIs REST y Códigos de Estado"** (Módulo 3A).
CRUD simulado sobre `data.json`, autenticación con **JSON Web Tokens** y respuestas
JSON con códigos de estado HTTP.

**Carpeta:** `C:\xampp\htdocs\pqrs_system\api-jwt-node`
**Servidor:** `http://localhost:3000`
**Credenciales:** `admin` / `123456`

---

## Versiones

| Herramienta | Versión |
|---|---|
| Node.js | v26.13.0 LTS |
| npm | 11.20.0 |
| Express | 5.3.0 |
| jsonwebtoken | 9.0.3 |
| cors | 2.8.6 |

> Node.js ya estaba instalado en el equipo. Solo se configuró npm
> (`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`) para que `npm` funcione
> en PowerShell.

---

## Estructura

```text
api-jwt-node/
├── server.js                 # Servidor y todas las rutas
├── data.json                 # "Base de datos" (array de tareas)
├── package.json              # Dependencias y script start
├── node_modules/             # Dependencias instaladas
├── postman/
│   └── JWT-Tareas.postman_collection.json
└── README.md
```

---

## Instalación y ejecución

```powershell
cd C:\xampp\htdocs\pqrs_system\api-jwt-node

# Dependencias (ya instaladas)
npm install

# Servidor
node server.js
```

Debes ver:

```text
Servidor Node.js corriendo en http://localhost:3000
```

---

## Endpoints

| Método | Ruta | Auth | Éxito | Descripción |
|---|---|---|---|---|
| `POST` | `/api/login` | No | `200` | Genera el JWT (`admin` / `123456`) |
| `GET` | `/api/tareas` | Bearer | `200` | Lista las tareas |
| `POST` | `/api/tareas` | Bearer | `201` | Crea una tarea (`titulo` obligatorio) |
| `PUT` | `/api/tareas/{id}` | Bearer | `200` | Actualiza `titulo` y/o `completado` |
| `DELETE` | `/api/tareas/{id}` | Bearer | `200` | Elimina la tarea y devuelve el ítem removido |

### Errores

| Código | Cuándo |
|---|---|
| `400 Bad Request` | Falta `titulo` o el JSON está mal formado |
| `401 Unauthorized` | Sin cabecera, sin `Bearer`, token inválido o expirado |
| `404 Not Found` | ID inexistente o ruta desconocida |
| `405 Method Not Allowed` | Método no soportado (ej. `PATCH`) |
| `500 Internal Server Error` | Error inesperado del servidor |

### Formato de respuesta

```json
{
  "success": true,
  "status": 201,
  "message": "Tarea creada con éxito",
  "data": { "id": 3, "titulo": "Implementar pruebas de API", "completado": false }
}
```

---

## Login

```http
POST /api/login
Content-Type: application/json

{ "username": "admin", "password": "123456" }
```

Respuesta (**200**):

```json
{
  "success": true,
  "status": 200,
  "message": "Autenticación exitosa. Token generado.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
}
```

### Anatomía del token

`header.payload.signature`

| Parte | Contenido |
|---|---|
| **Header** | `{"alg":"HS256","typ":"JWT"}` |
| **Payload** | `{"userId":1,"username":"admin","role":"administrador","iat":...,"exp":...}` |
| **Signature** | `HMACSHA256(base64Url(header) + "." + base64Url(payload), SECRET_KEY)` |

- `exp`: emisión + 3600 s (1 hora).
- `SECRET_KEY` vive solo en `server.js`.
- Si se altera un carácter, `jwt.verify()` falla → `401`.

---

## Pruebas ejecutadas

Suite contra el servidor real: **10/10 PASS** (más casos extra de 405 y JSON inválido).

| Grupo | Caso | HTTP | Resultado |
|---|---|---|---|
| Login | Credenciales válidas | 200 | token de 3 partes |
| Login | Password incorrecto | 401 | `Credenciales inválidas` |
| Seguridad | `GET /tareas` sin token | 401 | `Authorization faltante` |
| Seguridad | Token alterado | 401 | `Token inválido o expirado` |
| CRUD | `GET /tareas` | 200 | `total: 2` |
| CRUD | `POST` sin `titulo` | 400 | `El campo "titulo" es obligatorio` |
| CRUD | `POST` válido | 201 | id autogenerado |
| CRUD | `PUT /tareas/1` | 200 | `completado: true` |
| CRUD | `DELETE /tareas/2` | 200 | devuelve el ítem eliminado |
| CRUD | `DELETE /tareas/999` | 404 | `No se encontró la tarea con ID 999` |
| Extra | `PATCH /tareas/1` | 405 | `Method Not Allowed` |
| Extra | JSON mal formado | 400 | `JSON inválido en el cuerpo` |
| Extra | Ruta desconocida | 404 | `Ruta no encontrada` |

Al terminar, `data.json` se restauró a las 2 tareas iniciales.

### Evidencia

```json
// GET /api/tareas -> 200
{
  "success": true,
  "status": 200,
  "mensaje": "Acceso concedido para usuario: admin",
  "total": 2,
  "data": [
    { "id": 1, "titulo": "Aprender JWT en Node.js", "completado": false },
    { "id": 2, "titulo": "Configurar Postman", "completado": true }
  ]
}
```

```json
// POST /api/tareas -> 201
{
  "success": true,
  "status": 201,
  "message": "Tarea creada con éxito",
  "data": { "id": 3, "titulo": "Implementar pruebas de API", "completado": false }
}
```

```json
// PATCH /api/tareas/1 -> 405
{
  "success": false,
  "status": 405,
  "error": "Method Not Allowed",
  "message": "El método PATCH no está permitido en esta ruta"
}
```

---

## Postman

1. **Import** → `postman/JWT-Tareas.postman_collection.json`.
2. Verifica la variable `baseUrl = http://localhost:3000`.
3. Ejecuta **`0. Login`**: el script de *Tests* guarda el token en `{{token}}`.
4. Ejecuta **`1. Tareas`** y **`5. Seguridad`**.

---

## Notas de implementación

- **Express 5:** `req.body` puede ser `undefined` si no hay body; se usa
  `req.body ?? {}` para evitar excepciones.
- **JSON inválido:** se agregó un middleware de errores que responde `400` en JSON
  (por defecto Express devolvía HTML).
- **405:** se agregó `app.all()` para `/api/tareas` y `/api/tareas/:id`.
- **404:** se agregó un middleware final que responde JSON en vez del HTML de Express.
- **CORS:** `app.use(cors())` permite peticiones desde el navegador.
- **Persistencia:** `data.json` se escribe con `JSON.stringify(data, null, 2)`.

---

## Variante PHP

La misma API está implementada en PHP nativo (Módulo 3B) en:

```text
C:\xampp\htdocs\pqrs_system\api-jwt-php
```

Servidor: `http://localhost:8000` — ver `README.md` y `GUIA-PASO-A-PASO.md`.
