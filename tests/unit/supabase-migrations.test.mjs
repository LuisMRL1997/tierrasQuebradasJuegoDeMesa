import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { C } from '../../js/data/class-catalog.mjs';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('las migraciones SQL cubren todas las tablas, semillas de clase y políticas RLS', () => {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  assert.ok(files.length >= 2, 'Deben existir al menos las dos migraciones de la fase 10.7A');

  const combined = files.map(f => fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8')).join('\n');

  for (const table of [
    'public.game_classes',
    'public.profiles',
    'public.quiz_results',
    'public.character_preferences',
    'public.community_character_names'
  ]) {
    assert.match(combined, new RegExp(`create table ${table.replace('.', '\\.')}\\b`, 'i'));
    assert.match(combined, new RegExp(`alter table ${table.replace('.', '\\.')} enable row level security`, 'i'));
    assert.match(combined, new RegExp(`revoke all on table ${table.replace('.', '\\.')} from public, anon, authenticated`, 'i'));
  }

  for (const classId of Object.keys(C)) {
    assert.match(combined, new RegExp(`\\('${classId}'\\)`), `Falta la clase ${classId} en la semilla SQL`);
  }

  // Las políticas RLS usan (select auth.uid()) y especifican rol explícito.
  assert.match(combined, /\(select auth\.uid\(\)\)\s*=\s*id/i);
  assert.match(combined, /\(select auth\.uid\(\)\)\s*=\s*user_id/i);
  assert.doesNotMatch(combined, /\bservice_role\b.*\bbrowser\b/i);

  // Funciones security definer aisladas en schema private y con search_path fijo.
  assert.match(combined, /create schema if not exists private/i);
  assert.match(combined, /revoke all on schema private from public, anon, authenticated/i);
  const definerBlocks = combined.match(/security definer[\s\S]{0,80}/gi) || [];
  assert.ok(definerBlocks.length >= 3);
  for (const block of definerBlocks) {
    assert.match(block, /set search_path = ''/i);
  }

  // Separación estricta de nombres comunitarios y vista pública con security_invoker.
  assert.match(combined, /create view public\.community_name_pool\s+with \(security_invoker = true\)/i);
  assert.match(combined, /grant select \(id, class_id, character_name\)\s+on table public\.community_character_names to anon, authenticated/i);
  assert.doesNotMatch(combined, /grant\s+(insert|update|delete)[\s\S]{0,80}on table public\.community_character_names/i);
  assert.match(combined, /references auth\.users\(id\) on delete cascade/i);
});

test('.env.example no incluye credenciales reales y .gitignore excluye archivos .env', () => {
  const envExample = readFile('.env.example');
  assert.match(envExample, /TQ_SUPABASE_URL=https:\/\/YOUR_PROJECT_REF\.supabase\.co/);
  assert.match(envExample, /TQ_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_WITH_REAL_KEY/);
  assert.match(envExample, /SUPABASE_SECRET_KEY=sb_secret_REPLACE_ONLY_ON_SERVER/);
  assert.doesNotMatch(envExample, /eyJ[A-Za-z0-9_-]{10,}\./);

  const gitignore = readFile('.gitignore');
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\.local$/m);
});

test('la migración de alcance de invitados sigue a la de persistencia y conserva sus protecciones', () => {
  const name = '20270101000100_multiplayer_guest_scope.sql';
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(file => file.endsWith('.sql')).sort();
  assert.equal(files.at(-1), name);
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8');
  assert.match(sql, /create or replace function private\.tq_commit_guest_registry/i);
  assert.doesNotMatch(sql, /function public\./i);
  assert.match(sql, /scope/);
  assert.match(sql, /security definer set search_path = ''/);
  assert.match(sql, /'hash','subject','expiresAt','scope'/);
  assert.doesNotMatch(sql, /grant\s+[^;]*\bto\s+(anon|authenticated|public)\b/i);
  assert.doesNotMatch(sql, /drop\s+(table|policy)/i);
});
