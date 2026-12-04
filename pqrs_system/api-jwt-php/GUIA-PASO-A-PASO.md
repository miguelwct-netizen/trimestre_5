# Guía paso a paso — Taller JWT, APIs REST y Códigos de Estado

**Variante implementada:** Módulo 3B — PHP nativo
**Carpeta:** `C:\xampp\htdocs\pqrs_system\api-jwt-php`
**Servidor:** `http://localhost:8000`
**Credenciales:** `admin` / `123456`

> En este equipo **Node.js no está instalado**, por eso se usa la variante 3B
> (PHP nativo). El resultado es el mismo: login con JWT + CRUD sobre `data.json`.

---

## Paso 1 — Crear el proyecto e instalar la librería

Abre PowerShell y ejecuta:

```powershell
cd C:\xampp\htdocs\pqrs_system
mkdir api-jwt-php
cd api-jwt-php

C:\xampp\php\php.exe C:\xampp\composer.phar require firebase/php-jwt
```

Esto crea `composer.json`, `composer.lock` y la carpeta `vendor/` con la librería
`firebase/php-jwt`.

**Verificar:**

```powershell
Get-ChildItem
# composer.json  composer.lock  vendor/
```

---

## Paso 2 — Crear `data.json`

Es la "base de datos" simulada. Crea el archivo con este contenido:

```json
[
  { "id": 1, "titulo": "Aprender JWT en PHP", "completado": false },
  { "id": 2, "titulo": "Configurar Postman", "completado": true }
]
```

---

## Paso 3 — Crear `index.php`

El archivo completo ya está en:

```text
C:\xampp\htdocs\pqrs_system\api-jwt-php\index.php
```

Su estructura es esta:

| Bloque | Qué hace |
|---|---|
| Cabeceras | `Content-Type: application/json` + CORS (`Access-Control-Allow-*`) |
| `OPTIONS` | Responde `200` y termina (preflight del navegador) |
| `SECRET_KEY` | Clave privada que firma y valida el JWT |
| `leerDatos()` / `escribirDatos()` | Leen y guardan `data.json` |
| `enviarRespuesta()` | Envía el código HTTP y el JSON |
| Login | Si `admin` / `123456` → genera el token; si no → `401` |
| Verificación | Lee `Authorization: Bearer <token>` y valida con `JWT::decode()` |
| Routing `/tareas` | `GET`, `POST`, `PUT`, `DELETE` con sus códigos |
| `default` | Responde `405` para métodos no soportados |

### Puntos clave del código

**Generar el token (login):**

```php
$issuedAt = time();
$payload = [
    'iat' => $issuedAt,
    'exp' => $issuedAt + 3600,
    'data' => [
        'userId'   => 1,
        'username' => 'admin',
        'role'     => 'administrador',
    ],
];
$jwt = JWT::encode($payload, SECRET_KEY, 'HS256');
```

**Validar el token (rutas protegidas):**

```php
$headers = obtenerHeaders();
$authHeader = $headers['Authorization'] ?? '';
preg_match('/^Bearer\s+(.+)$/i', $authHeader, $m);

try {
    $decoded = JWT::decode($m[1], new Key(SECRET_KEY, 'HS256'));
    $usuarioActual = $decoded->data;
} catch (Exception $e) {
    enviarRespuesta(401, [ /* Token inválido o expirado */ ]);
}
```

---

## Paso 4 — Ejecutar el servidor

```powershell
cd C:\xampp\htdocs\pqrs_system\api-jwt-php
C:\xampp\php\php.exe -S localhost:8000 index.php
```

Debes ver:

```text
PHP 8.2.12 Development Server (http://localhost:8000) started
```

> `index.php` al final actúa como router, por eso las rutas funcionan como
> `http://localhost:8000/api/login` (sin `/index.php`).
> Si arrancas con `php -S localhost:8000` sin router, usa
> `http://localhost:8000/index.php/api/login`.

---

## Paso 5 — Probar el login

### Con curl

```powershell
curl.exe -s -X POST http://localhost:8000/api/login `
  -H "Content-Type: application/json" `
  -d '{\"username\":\"admin\",\"password\":\"123456\"}'
```

### Con Postman

1. Método: **POST**
2. URL: `http://localhost:8000/api/login`
3. **Body** → **raw** → **JSON**:

```json
{ "username": "admin", "password": "123456" }
```

4. **Send**

Respuesta esperada (**200 OK**):

```json
{
  "success": true,
  "status": 200,
  "message": "Autenticación exitosa. Token generado.",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

Copia el valor de `token`.

---

## Paso 6 — Probar el CRUD

En Postman, para **todas** estas peticiones agrega el header:

```text
Authorization: Bearer <TU_TOKEN>
```

| # | Método | URL | Body (raw JSON) | Esperado |
|---|---|---|---|---|
| 1 | `GET` | `/api/tareas` | — | `200` + `total: 2` |
| 2 | `POST` | `/api/tareas` | `{"titulo":"Implementar pruebas de API"}` | `201` + tarea con id 3 |
| 3 | `PUT` | `/api/tareas/1` | `{"completado":true}` | `200` + tarea actualizada |
| 4 | `DELETE` | `/api/tareas/2` | — | `200` + ítem eliminado |

### Resultados reales de la ejecución

```json
// GET /api/tareas -> 200
{
  "success": true,
  "status": 200,
  "mensaje": "Acceso concedido para usuario: admin",
  "total": 2,
  "data": [
    { "id": 1, "titulo": "Aprender JWT en PHP", "completado": false },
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
// PUT /api/tareas/1 -> 200
{
  "success": true,
  "status": 200,
  "message": "Tarea actualizada correctamente",
  "data": { "id": 1, "titulo": "Aprender JWT en PHP", "completado": true }
}
```

```json
// DELETE /api/tareas/2 -> 200
{
  "success": true,
  "status": 200,
  "message": "Tarea eliminada con éxito",
  "data": { "id": 2, "titulo": "Configurar Postman", "completado": true }
}
```

> Al terminar, `data.json` se restaura a las 2 tareas iniciales.

---

## Paso 7 — Probar los errores

| Caso | Cómo hacerlo | Esperado |
|---|---|---|
| Sin token | `GET /api/tareas` sin header | `401` "Cabecera de autorización faltante" |
| Token alterado | Agrega un carácter al final del token | `401` "Token inválido o expirado" |
| Formato incorrecto | Header sin `Bearer` | `401` "Formato de token inválido" |
| Falta `titulo` | `POST /api/tareas` con `{}` | `400` "El campo 'titulo' es obligatorio" |
| ID inexistente | `DELETE /api/tareas/999` | `404` "No se encontró la tarea con ID 999" |
| Ruta desconocida | `GET /api/otra` | `404` "Ruta no encontrada" |
| Método no soportado | `PATCH /api/tareas/1` | `405` |

### Ejemplos reales

```json
// Sin token -> 401
{ "success": false, "status": 401, "error": "Unauthorized",
  "message": "Cabecera de autorización (Authorization) faltante" }
```

```json
// Token alterado -> 401
{ "success": false, "status": 401, "error": "Unauthorized",
  "message": "Token inválido o expirado", "detalle": "Signature verification failed" }
```

```json
// POST sin titulo -> 400
{ "success": false, "status": 400, "error": "Bad Request",
  "message": "El campo 'titulo' es obligatorio" }
```

---

## Paso 8 — Anatomía del JWT generado

Un JWT tiene 3 partes separadas por puntos:

```text
header.payload.signature
```

| Parte | Contenido real |
|---|---|
| **Header** | `{"typ":"JWT","alg":"HS256"}` |
| **Payload** | `{"iat":...,"exp":...,"data":{"userId":1,"username":"admin","role":"administrador"}}` |
| **Signature** | `HMACSHA256(base64Url(header) + "." + base64Url(payload), SECRET_KEY)` |

- `iat`: momento de emisión (timestamp UNIX).
- `exp`: `iat + 3600` → el token dura **1 hora**.
- Si cambias un solo carácter del payload o de la firma, la validación falla con `401`.
- `SECRET_KEY` nunca viaja al cliente: solo está en `index.php`.

Para ver el payload de un token, pega el token en **https://jwt.io** o decodifica
la parte del medio en Base64Url.

---

## Paso 9 — Usar la colección de Postman

1. Postman → **Import**.
2. Selecciona:

```text
C:\xampp\htdocs\pqrs_system\api-jwt-php\postman\JWT-Tareas.postman_collection.json
```

3. Verifica la variable `baseUrl = http://localhost:8000`.
4. Ejecuta **`0. Login`**: el script de *Tests* guarda el token en `{{token}}`.
5. Ejecuta **`1. Tareas`** y **`5. Seguridad`**.

---

## Resumen de códigos de estado

| Código | Significado | Cuándo ocurre aquí |
|---|---|---|
| `200` | OK | Login, GET, PUT y DELETE correctos |
| `201` | Created | POST de una tarea nueva |
| `400` | Bad Request | Falta `titulo` o body inválido |
| `401` | Unauthorized | Sin token, token alterado o expirado |
| `403` | Forbidden | (Reservado para permisos; no aplica en este CRUD) |
| `404` | Not Found | ID inexistente o ruta desconocida |
| `405` | Method Not Allowed | `PATCH` u otro método no soportado |

---

## Solución de problemas

| Síntoma | Causa / solución |
|---|---|
| `401` en todo | Falta el header `Authorization: Bearer <token>` |
| `404` en `/login` | Usa `/api/login` o arranca con `php -S localhost:8000 index.php` |
| `Could not open input file` | Estás en otra carpeta; entra a `api-jwt-php` |
| Puerto 8000 ocupado | Cambia el puerto: `php -S localhost:8001 index.php` |
| `apache_request_headers()` no existe | El código ya usa `obtenerHeaders()`, compatible con el servidor embebido |
| El token expiró | Vuelve a hacer login (dura 3600 s) |

---

## Resultado

- **22/22 pruebas PASS** (login, seguridad, CRUD, persistencia).
- `data.json` restaurado a su estado inicial.
- Documentación completa: `README.md`.
