// scripts/run-sql.js
// Ejecuta un archivo SQL contra la BD configurada en .env.
// Uso: node scripts/run-sql.js db/pqrs_system_2.sql
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const file = process.argv[2];
if (!file) {
  console.error('❌ Uso: node scripts/run-sql.js <archivo.sql>');
  process.exit(1);
}

const sqlPath = path.resolve(file);
if (!fs.existsSync(sqlPath)) {
  console.error(`❌ No existe: ${sqlPath}`);
  process.exit(1);
}

const cli = process.env.MYSQL_CLI || 'C:\\xampp\\mysql\\bin\\mysql.exe';
const args = [
  '-h', process.env.DB_HOST || '127.0.0.1',
  '-P', String(process.env.DB_PORT || 3306),
  '-u', process.env.DB_USER || 'root',
];
if (process.env.DB_PASSWORD) args.push(`-p${process.env.DB_PASSWORD}`);
args.push(process.env.DB_NAME || 'pqrs_system');

const result = spawnSync(cli, args, {
  input: fs.readFileSync(sqlPath, 'utf8'),
  encoding: 'utf8',
  shell: false,
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error) {
  console.error(`❌ No se pudo ejecutar ${cli}: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
