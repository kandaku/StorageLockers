import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const demo = process.argv.includes('--demo');
const sqlFile = demo ? 'init-demo.sql' : 'schema.sql';

try {
  const sql = await readFile(new URL(sqlFile, import.meta.url), 'utf8');
  await pool.query(sql);
  console.log(demo ? 'Схема применена, тестовые данные добавлены.' : 'Схема базы данных применена.');
} catch (error) {
  console.error(`Ошибка выполнения ${sqlFile}:`, error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
