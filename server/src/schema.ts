/** テーブル作成SQL(docs/sql/schema.sql)の場所と、その中の1テーブル分の取り出し */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** 配布用のフォルダでは SCHEMA_PATH で SQL の場所を指定する */
export const schemaPath = () => (process.env.SCHEMA_PATH ? path.resolve(process.env.SCHEMA_PATH) : path.resolve(here, '../../docs/sql/schema.sql'));

export const schemaSql = () => readFileSync(schemaPath(), 'utf8');

/** CREATE TABLE 文を1つ取り出す(あとから増えたテーブルを、古いデータベースに作るときに使う) */
export function createTableSql(sql: string, table: string): string {
  const m = new RegExp(`CREATE TABLE ${table} \\([\\s\\S]*?\\) ENGINE=InnoDB[^;]*;`).exec(sql);
  if (!m) throw new Error(`schema.sql に ${table} がありません`);
  return m[0];
}
