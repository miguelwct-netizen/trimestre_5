const db = require('../config/sqliteDb');

const getAll = async () => {
  return db.prepare('SELECT * FROM productos').all();
};

const create = async (producto) => {
  const stmt = db.prepare('INSERT INTO productos (nombre, precio, stock) VALUES (?, ?, ?)');
  const info = stmt.run(producto.nombre, producto.precio, producto.stock);
  return { id: info.lastInsertRowid, ...producto };
};

const getById = async (id) => {
  return db.prepare('SELECT * FROM productos WHERE id = ?').get(id) || null;
};

const update = async (id, datos) => {
  const existente = getById(id);
  if (!existente) return null;

  const nombre = datos.nombre ?? existente.nombre;
  const precio = datos.precio !== undefined ? Number(datos.precio) : existente.precio;
  const stock = datos.stock !== undefined ? Number(datos.stock) : existente.stock;

  db.prepare('UPDATE productos SET nombre = ?, precio = ?, stock = ? WHERE id = ?').run(nombre, precio, stock, id);
  return { id: Number(id), nombre, precio, stock };
};

const remove = async (id) => {
  const info = db.prepare('DELETE FROM productos WHERE id = ?').run(id);
  return info.changes > 0;
};

module.exports = { getAll, getById, create, update, remove };