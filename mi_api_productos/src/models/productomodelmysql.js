const { pool } = require('../config/mysqlDb');

const getAll = async () => {
  const [rows] = await pool.query('SELECT * FROM productos');
  return rows;
};

const create = async (producto) => {
  if (!producto || typeof producto !== 'object' || Array.isArray(producto)) {
    const err = new Error('Se esperaba un objeto con nombre y precio');
    err.status = 400;
    throw err;
  }

  const { nombre, precio, stock } = producto;

  if (!nombre || precio === undefined) {
    const err = new Error('nombre y precio son obligatorios');
    err.status = 400;
    throw err;
  }

  const query = 'INSERT INTO productos(nombre, precio, stock) VALUES (?, ?, ?)';
  console.log('Consulta', query);
  const [result] = await pool.execute(query, [nombre, Number(precio), Number(stock ?? 0)]);

  return { id: result.insertId, nombre, precio: Number(precio), stock: Number(stock ?? 0) };
};

const getById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [id]);
  return rows[0] || null;
};

const update = async (id, datos) => {
  const existente = await getById(id);
  if (!existente) return null;

  const nombre = datos.nombre ?? existente.nombre;
  const precio = datos.precio !== undefined ? Number(datos.precio) : existente.precio;
  const stock = datos.stock !== undefined ? Number(datos.stock) : existente.stock;

  await pool.execute(
    'UPDATE productos SET nombre = ?, precio = ?, stock = ? WHERE id = ?',
    [nombre, precio, stock, id]
  );

  return { id: Number(id), nombre, precio, stock };
};

const remove = async (id) => {
  const [result] = await pool.execute('DELETE FROM productos WHERE id = ?', [id]);
  return result.affectedRows > 0;
};

module.exports = { getAll, getById, create, update, remove };