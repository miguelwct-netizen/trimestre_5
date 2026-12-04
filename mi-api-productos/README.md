# Taller: De Archivos JSON a MySQL con Node.js

Un solo proyecto con todos los archivos dentro de `src/`, tal como muestra la guía. El controlador y las rutas son los mismos en los tres momentos; solo cambia la importación del modelo y la inicialización de la base de datos.

## Estructura

```
mi-api-productos/
├── src/
│   ├── config/
│   │   ├── jsonDb.js          # fs/promises + data/productos.json
│   │   ├── sqliteDb.js        # better-sqlite3 + data/productos.db
│   │   └── mysqlDb.js         # pool mysql2 + tabla productos
│   ├── controllers/
│   │   └── productoController.js
│   ├── models/
│   │   ├── productoModelJson.js
│   │   ├── productoModelSqlite.js
│   │   └── productoModelMysql.js
│   ├── routes/
│   │   └── productoRoutes.js
│   └── app.js
├── data/
│   ├── productos.json         # Momento 1
│   └── productos.db           # Momento 2 (se crea solo)
├── .env                       # credenciales de MySQL (no se sube)
├── .env.example               # plantilla
├── database.sql               # script de la base taller_node
├── package.json
├── README.md
└── server.js
```

## Instalación

```bash
npm install
```

## Ejecutar

```bash
npm run dev      # nodemon
npm start        # node
```

Servidor: `http://localhost:3000`

> Los tres momentos usan el puerto 3000. Si está ocupado:
> ```powershell
> Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess -Force
> ```

## Cambiar de momento

Solo hay que tocar **dos archivos**: `src/controllers/productoController.js` y `server.js`. No hay que tocar `start()`: ahí ya está resuelto y ejecuta solo el inicializador que esté importado.

> **Regla de oro:** deja **una sola línea descomentada** en cada archivo y comenta las otras dos.

Por defecto está activo el **Momento 3 (MySQL)**.

### Momento 1 — JSON

En `src/controllers/productoController.js`:

```js
const Producto = require('../models/productoModelJson');
// const Producto = require('../models/productoModelSqlite');
// const Producto = require('../models/productoModelMysql');
```

En `server.js`:

```js
const { inicializarDB } = require('./src/config/jsonDb');
// require('./src/config/sqliteDb');
// const { initDB } = require('./src/config/mysqlDb');
```

### Momento 2 — SQLite

En `src/controllers/productoController.js`:

```js
// const Producto = require('../models/productoModelJson');
const Producto = require('../models/productoModelSqlite');
// const Producto = require('../models/productoModelMysql');
```

En `server.js`:

```js
// const { inicializarDB } = require('./src/config/jsonDb');
require('./src/config/sqliteDb');
// const { initDB } = require('./src/config/mysqlDb');
```

El `require` de SQLite ya crea `data/productos.db` y la tabla; no hace falta llamar nada más.

### Momento 3 — MySQL (activo por defecto)

En `src/controllers/productoController.js`:

```js
// const Producto = require('../models/productoModelJson');
// const Producto = require('../models/productoModelSqlite');
const Producto = require('../models/productoModelMysql');
```

En `server.js`:

```js
// const { inicializarDB } = require('./src/config/jsonDb');
// require('./src/config/sqliteDb');
const { initDB } = require('./src/config/mysqlDb');
```

### Por qué no da error al descomentar

`start()` usa `typeof` para llamar solo a lo que exista:

```js
if (typeof inicializarDB === 'function') await inicializarDB();
if (typeof initDB === 'function') await initDB();
```

Así, si dejas una línea de más descomentada (o te olvidas de comentar alguna), **no aparece `ReferenceError`** ni `initDB is not defined`. Y `jsonDb.js` guarda el archivo con ruta fija al proyecto, así que funciona aunque ejecutes `node server.js` desde otra carpeta.

## Endpoints (idénticos en los 3 momentos)

| Método | URL | Acción | Éxito | Error |
|---|---|---|---|---|
| GET | `/api/productos` | Listar | 200 `[]` o array | — |
| POST | `/api/productos` | Crear | 201 producto | 400 |
| GET | `/api/productos/:id` | Obtener uno | 200 producto | 404 |
| PUT | `/api/productos/:id` | Actualizar | 200 producto | 400 / 404 |
| DELETE | `/api/productos/:id` | Eliminar | 204 sin cuerpo | 404 |

Body para crear/actualizar:

```json
{
  "nombre": "Laptop HP",
  "precio": 2500000,
  "stock": 10
}
```

- `nombre` y `precio` son obligatorios.
- `stock` es opcional (por defecto `0`).
- En el Momento 1 el `id` es string (timestamp); en SQLite/MySQL es numérico (`AUTO_INCREMENT`).
- El `id` no se puede cambiar con un PUT.

## Las 14 pruebas de la guía

1. `GET /api/productos` → `200 []`
2. `POST` Laptop HP → `201` con id
3. `POST` Mouse Logitech → `201` con id
4. `GET /api/productos` → los 2 productos
5. `GET /api/productos/:id` → el producto
6. `GET /api/productos/999999999` → `404 {"error":"Producto no encontrado"}`
7. `PUT /api/productos/:id` → producto actualizado
8. `PUT` con id inexistente → `404`
9. `DELETE /api/productos/:id` → `204` sin cuerpo
10. `DELETE` repetido → `404`
11. `POST {"precio":500000}` → `400 {"error":"nombre y precio son obligatorios"}`
12. `POST` con un array → `400 {"error":"Se esperaba un objeto con nombre y precio"}`
13. `POST` con `Content-Type: text/plain` → `400 {"error":"nombre y precio son obligatorios"}`
14. `GET /api/productos` → solo queda Mouse Logitech

En Postman: método + URL, y para POST/PUT usar **Body → raw → JSON**.

## Momento 1 — JSON

- Archivo: `data/productos.json`
- Se crea automáticamente si no existe.
- Si está vacío o corrupto, se reinicia a `[]`.
- Cada POST reescribe el archivo en disco.
- `jsonDb.js` calcula la ruta desde su propia ubicación, así que funciona aunque ejecutes `node server.js` desde otra carpeta.

## Momento 2 — SQLite

- Archivo: `data/productos.db` (se crea automáticamente).
- Usa `AUTOINCREMENT` y modo WAL.
- Los datos persisten al reiniciar el servidor.

## Momento 3 — MySQL

La base y la tabla se pueden crear con `database.sql` (incluye el `DROP TABLE` de la guía). La app ejecuta `initDB()` al arrancar y crea la tabla si no existe.

`.env` (no se sube al repositorio):

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASSWORD=123456789
DB_NAME=taller_node
```

Se incluye `.env.example` como plantilla. Si tu MySQL usa el puerto estándar, cambia `DB_PORT=3306`.

> El `.env` no viene dentro del material del taller: la guía solo muestra la estructura y el uso de `process.env`, por eso se crea a partir de `.env.example`.

## Reflexión final

**¿Por qué usar un Pool de conexiones en MySQL?**
Abrir una conexión nueva por cada petición implica handshake y autenticación, consume recursos y limita la concurrencia. El pool reutiliza hasta `connectionLimit` conexiones, las presta a cada consulta y las devuelve al terminar. Se reducen la latencia y el riesgo de agotar las conexiones del servidor.

**¿Por qué son obligatorias las consultas parametrizadas (`?`)?**
Porque separan el SQL de los datos. El valor enviado por el usuario se trata siempre como dato, nunca como código SQL. Sin parámetros, un valor como `' OR 1=1 --` podría modificar la consulta (inyección SQL). Con `pool.execute(query, [valores])` el driver vincula y escapa cada valor de forma segura.
