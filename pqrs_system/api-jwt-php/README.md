# API REST de Tareas con JWT — PHP Nativo

Implementación del taller **"JWT, APIs REST y Códigos de Estado"** (Módulo 3B).
CRUD simulado sobre un archivo `data.json`, autenticación con **JSON Web Tokens** y
respuestas JSON con códigos de estado HTTP.

> **¿Por qué PHP y no Node.js?** El taller trae dos variantes (3A Node/Express y
> 3B PHP Nativo). En este equipo **Node.js no está instalado**, así que se implementó
> la variante **3B (PHP Nativo)**, que además usa la misma base tecnológica del
> proyecto PQRS (PHP 8.2 + `firebase/php-jwt`).

---

## Estructura

```text
api-jwt-php/
├── index.php                 # Servidor y todas las rutas
├── data.json                 # "Base de datos" (array de tareas)
├── composer.json             # Dependencia firebase/php-jwt ^7.2
├── vendor/                   # Dependencias instaladas
├── postman/
│   └── JWT-Tareas.postman_collection.json
└── README.md
```

---

## Instalación y ejecución

```powershell
cd C:\xampp\htdocs\pqrs_system\api-jwt-php

# Dependencias (ya instaladas)
C:\xampp\php\php.exe C:\xampp\composer.phar install

# Servidor (index.php como router -> acepta /api/... directamente)
C:\xampp\php\php.exe -S localhost:8000 index.php
```

Servidor disponible en **`http://localhost:8000`**.

También funciona el arranque del taller, sin router:

```powershell
C:\xampp\php\php.exe -S localhost:8000
# y usando la base http://localhost:8000/index.php
```

Ambas formas funcionan porque el enrutamiento se hace con `strpos()` sobre
`REQUEST_URI`, igual que en el documento.

---

## Endpoints

| Método | Ruta | Auth | Éxito | Descripción |
|---|---|---|---|---|
| `POST` | `/api/login` | No | `200` | Genera el JWT (credenciales `admin` / `123456`) |
| `GET` | `/api/tareas` | Bearer | `200` | Lista las tareas |
| `POST` | `/api/tareas` | Bearer | `201` | Crea una tarea (`titulo` obligatorio) |
| `PUT` | `/api/tareas/{id}` | Bearer | `200` | Actualiza `titulo` y/o `completado` |
| `DELETE` | `/api/tareas/{id}` | Bearer | `200` | Elimina la tarea y devuelve el ítem removido |

### Errores

| Código | Cuándo |
|---|---|
| `400 Bad Request` | Falta `titulo` o el body es inválido |
| `401 Unauthorized` | Sin cabecera, sin `Bearer`, token inválido o expirado |
| `404 Not Found` | ID inexistente o ruta desconocida |
| `405 Method Not Allowed` | Método no soportado (ej. `PATCH`) |

### Formato de respuesta

```json
{
  "success": true,
  "status": 200,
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

Respuesta:

```json
{
  "success": true,
  "status": 200,
  "message": "Autenticación exitosa. Token generado.",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...."
}
```

### Anatomía del token generado

`header.payload.signature`

| Parte | Contenido |
|---|---|
| **Header** | `{"typ":"JWT","alg":"HS256"}` |
| **Payload** | `{"iat":...,"exp":...,"data":{"userId":1,"username":"admin","role":"administrador"}}` |
| **Signature** | `HMACSHA256(base64Url(header) + "." + base64Url(payload), SECRET_KEY)` |

- `iat`: emisión (timestamp UNIX).
- `exp`: emisión + 3600 s (1 hora).
- La clave `SECRET_KEY` vive solo en el servidor (`index.php`).
- Si se altera un carácter del payload o de la firma, `JWT::decode()` falla y la API
  responde `401 Token inválido o expirado`.

---

## Pruebas ejecutadas

Suite automatizada con `curl` contra el servidor real: **22/22 PASS**.

| Grupo | Caso | HTTP | Resultado |
|---|---|---|---|
| Login | Credenciales válidas | 200 | token de 3 partes |
| Login | Password incorrecto | 401 | `Credenciales inválidas...` |
| Login | Sin body | 401 | `Credenciales inválidas...` |
| Login | Usuario inexistente | 401 | `Credenciales inválidas...` |
| Seguridad | `GET /tareas` sin token | 401 | `Authorization faltante` |
| Seguridad | Token inválido | 401 | `Token inválido o expirado` |
| Seguridad | Header sin `Bearer` | 401 | `Formato de token inválido` |
| Seguridad | Token expirado | 401 | `Token inválido o expirado` |
| Seguridad | `OPTIONS` (CORS) | 200 | sin body |
| CRUD | `GET /tareas` | 200 | `total: 2` |
| CRUD | `POST` sin `titulo` | 400 | `El campo 'titulo' es obligatorio` |
| CRUD | `POST` con `titulo` vacío | 400 | mismo mensaje |
| CRUD | `POST` válido | 201 | id autogenerado |
| CRUD | `PUT /tareas/1` | 200 | `completado: true` |
| CRUD | `PUT /tareas/999` | 404 | `No se encontró la tarea con ID 999` |
| CRUD | `DELETE /tareas/2` | 200 | devuelve el ítem eliminado |
| CRUD | `DELETE /tareas/999` | 404 | `No se encontró la tarea con ID 999` |
| CRUD | Ruta desconocida | 404 | `Ruta no encontrada` |
| CRUD | `PATCH` | 405 | `no está permitido` |
| Persistencia | `data.json` tras altas/bajas | — | 2 tareas (`id` 1 y 3) |

Al terminar, `data.json` se restauró a su estado inicial (2 tareas semilla).

---

## Postman

1. **Import** → `postman/JWT-Tareas.postman_collection.json`.
2. Ejecuta **`0. Login`**: el script de la pestaña *Tests* guarda el token en
   `{{token}}` automáticamente.
3. El resto de peticiones ya envían `Authorization: Bearer {{token}}`.
4. La carpeta **`5. Seguridad`** valida `401`, `400` y `404` con tests automáticos.

La variable `baseUrl` viene con `http://localhost:8000`. Si arrancas el servidor sin
router, cámbiala a `http://localhost:8000/index.php`.

---

## Notas de implementación

- **Cabeceras compatibles:** el taller usa `apache_request_headers()`, que no existe
  en el servidor embebido de PHP. Se reemplazó por `obtenerHeaders()` (usa
  `getallheaders()` y, si no está, reconstruye desde `$_SERVER['HTTP_*']`).
- **`Bearer` estricto:** se valida con `preg_match('/^Bearer\s+(.+)$/i', ...)` en
  lugar de `sscanf()`, para distinguir "falta la cabecera" de "formato inválido".
- **`405 Method Not Allowed`:** se agregó un `default` al `switch` para que métodos
  como `PATCH` no devuelvan una respuesta vacía.
- **Body vacío:** `leerBody()` devuelve `[]` si el body no es JSON válido, evitando
  warnings de `json_decode(null)`.
- **Persistencia:** `data.json` se escribe con `JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE`.
- **CORS:** se responde `200` a `OPTIONS` y se envían las cabeceras
  `Access-Control-Allow-*`.
