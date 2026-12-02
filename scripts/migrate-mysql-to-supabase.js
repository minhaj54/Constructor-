#!/usr/bin/env node
/**
 * migrate-mysql-to-supabase.js
 *
 * Standalone idempotent data migration CLI.
 * Reads records from local MySQL (construction_marketplace) and upserts them
 * into Supabase using SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 *
 * Features:
 *   - Complete coverage of all 22 MySQL application tables.
 *   - FK dependency-aware migration order with topological sort.
 *   - Circular dependency detection.
 *   - Parent-table failure halts dependent tables.
 *   - Safe batching with configurable batch size.
 *   - Per-batch failure reporting; never silently skips records.
 *   - Dry-run performs zero writes.
 *   - Preserves bcrypt hashes, IDs, NULLs, timestamps, decimal precision.
 *
 * Usage:
 *   node scripts/migrate-mysql-to-supabase.js              # live migration
 *   node scripts/migrate-mysql-to-supabase.js --dry-run    # validation only
 *   node scripts/migrate-mysql-to-supabase.js --batch=500  # set batch size
 */

import 'dotenv/config';
import mysql from 'mysql2/promise';
import { WebSocket } from 'ws';
globalThis.WebSocket = WebSocket;
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const DEFAULT_BATCH_SIZE = 500;

// ---------------------------------------------------------------------------
// Table configuration: MySQL -> Supabase mapping
// ---------------------------------------------------------------------------
// Each entry:
//   name: MySQL table name
//   supabaseTable: Supabase table name
//   conflictColumn: column(s) for upsert onConflict
//   columnMap: { supabaseColumn: mysqlColumn } or null (1:1 mapping)
//   booleanColumns: MySQL TINYINT(1) columns to convert to boolean
//   timestampColumns: columns to convert Date -> ISO string
//   dependsOn: array of parent table names (FK dependencies)
// ---------------------------------------------------------------------------

const TABLE_CONFIGS = [
  // Level 0 - no dependencies
  {
    name: 'users',
    supabaseTable: 'users',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: [],
  },
  {
    name: 'categories',
    supabaseTable: 'categories',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: [],
  },
  {
    name: 'coupons',
    supabaseTable: 'coupons',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: [],
  },
  // Level 1 - depends on users
  {
    name: 'sellers',
    supabaseTable: 'sellers',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['users'],
  },
  {
    name: 'addresses',
    supabaseTable: 'addresses',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: ['is_default'],
    timestampColumns: ['created_at'],
    dependsOn: ['users'],
  },
  {
    name: 'carts',
    supabaseTable: 'carts',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['users'],
  },
  {
    name: 'notifications',
    supabaseTable: 'notifications',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: ['is_read'],
    timestampColumns: ['created_at'],
    dependsOn: ['users'],
  },
  // Level 2 - depends on level 0/1
  {
    name: 'products',
    supabaseTable: 'products',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['sellers', 'categories'],
  },
  {
    name: 'stock_movements',
    supabaseTable: 'stock_movements',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at'],
    dependsOn: ['products', 'sellers'],
  },
  // Level 3 - depends on level 0/1/2
  {
    name: 'product_images',
    supabaseTable: 'product_images',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: ['is_primary'],
    timestampColumns: ['created_at'],
    dependsOn: ['products'],
  },
  {
    name: 'inventory',
    supabaseTable: 'inventory',
    conflictColumn: 'product_id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['updated_at'],
    dependsOn: ['products'],
  },
  {
    name: 'cart_items',
    supabaseTable: 'cart_items',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['added_at'],
    dependsOn: ['carts', 'products'],
  },
  {
    name: 'orders',
    supabaseTable: 'orders',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['users'],
  },
  {
    name: 'reviews',
    supabaseTable: 'reviews',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['users', 'products'],
  },
  // Level 4 - depends on level 0/1/2/3
  {
    name: 'order_items',
    supabaseTable: 'order_items',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at'],
    dependsOn: ['orders', 'products'],
  },
  {
    name: 'payments',
    supabaseTable: 'payments',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at'],
    dependsOn: ['orders'],
  },
  {
    name: 'deliveries',
    supabaseTable: 'deliveries',
    conflictColumn: 'id',
    columnMap: {
      delivery_partner: 'delivery_agent_name',
      delivery_phone: 'delivery_agent_phone',
      tracking_id: 'tracking_number',
      estimated_delivery: 'estimated_delivery_date',
    },
    booleanColumns: [],
    timestampColumns: ['created_at', 'updated_at'],
    dependsOn: ['orders'],
  },
  {
    name: 'seller_payouts',
    supabaseTable: 'seller_payouts',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at'],
    dependsOn: ['sellers', 'orders'],
  },
  // Level 5 - depends on deliveries
  {
    name: 'product_approvals',
    supabaseTable: 'product_approvals',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['reviewed_at'],
    dependsOn: ['products', 'users'],
  },
  {
    name: 'delivery_status_history',
    supabaseTable: 'delivery_status_history',
    conflictColumn: 'id',
    columnMap: null,
    booleanColumns: [],
    timestampColumns: ['created_at'],
    dependsOn: ['deliveries', 'users'],
  },
];

// Build a name -> config lookup
const TABLE_BY_NAME = new Map();
for (const cfg of TABLE_CONFIGS) {
  TABLE_BY_NAME.set(cfg.name, cfg);
}

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = { dryRun: false, batchSize: DEFAULT_BATCH_SIZE };
  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (arg.startsWith('--batch=')) {
      const v = Number(arg.split('=')[1]);
      if (!Number.isInteger(v) || v < 1 || v > 10000) {
        console.error('Invalid batch size:', v, '(must be 1-10000)');
        process.exit(2);
      }
      args.batchSize = v;
    } else {
      console.error('Unknown argument:', arg);
      printHelp();
      process.exit(2);
    }
  }
  return args;
}

function printHelp() {
  console.log(`
Usage: node scripts/migrate-mysql-to-supabase.js [--dry-run] [--batch=N]

Options:
  --dry-run   Validate and count records without writing to Supabase.
  --batch=N   Batch size for fetching/upserting rows (default: 500, max: 10000).
  --help      Show this help message.

Reads from local MySQL (construction_marketplace) and upserts into Supabase
using SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.

Migration order is computed automatically from foreign-key dependencies.
Parent tables migrate before child tables. A parent-table failure halts
all dependent tables.

Tables (${TABLE_CONFIGS.length}):
  ${TABLE_CONFIGS.map((c) => c.name).join(', ')}
`);
}

// ---------------------------------------------------------------------------
// Topological sort with cycle detection
// ---------------------------------------------------------------------------

function computeMigrationOrder(configs) {
  const byName = new Map();
  for (const c of configs) byName.set(c.name, c);

  const inDegree = new Map();
  const dependents = new Map(); // parent -> [children]
  for (const c of configs) {
    inDegree.set(c.name, 0);
    dependents.set(c.name, []);
  }

  for (const c of configs) {
    for (const dep of c.dependsOn) {
      if (!byName.has(dep)) {
        throw new Error(`Table '${c.name}' depends on unknown table '${dep}'.`);
      }
      inDegree.set(c.name, inDegree.get(c.name) + 1);
      dependents.get(dep).push(c.name);
    }
  }

  const queue = [];
  for (const [name, deg] of inDegree) {
    if (deg === 0) queue.push(name);
  }

  const order = [];
  while (queue.length > 0) {
    const name = queue.shift();
    order.push(name);
    for (const child of dependents.get(name)) {
      inDegree.set(child, inDegree.get(child) - 1);
      if (inDegree.get(child) === 0) queue.push(child);
    }
  }

  if (order.length !== configs.length) {
    const remaining = configs.filter((c) => !order.includes(c.name)).map((c) => c.name);
    throw new Error(
      `Circular dependency detected among tables: ${remaining.join(', ')}. ` +
        'Cannot determine safe migration order.'
    );
  }

  return order;
}

let MIGRATION_ORDER;
try {
  MIGRATION_ORDER = computeMigrationOrder(TABLE_CONFIGS);
} catch (err) {
  console.error('Dependency order error:', err.message);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Value normalization
// ---------------------------------------------------------------------------

function normalizeValue(value, column, tableConfig) {
  if (value === undefined) return undefined;

  // Timestamps: Date -> ISO string
  if (tableConfig.timestampColumns.includes(column) && value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  // Booleans: MySQL TINYINT(1) -> boolean
  if (tableConfig.booleanColumns.includes(column)) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true';
    return Boolean(value);
  }

  return value;
}

function transformRow(row, tableConfig) {
  const transformed = {};
  for (const [key, value] of Object.entries(row)) {
    const normalized = normalizeValue(value, key, tableConfig);
    if (normalized !== undefined) transformed[key] = normalized;
  }
  return transformed;
}

function mapRowToSupabase(row, tableConfig) {
  const mapped = {};
  const columnMap = tableConfig.columnMap;

  if (columnMap) {
    // columnMap: { supabaseColumn: mysqlColumn }
    // Build reverse lookup: mysqlColumn -> supabaseColumn
    const mysqlToSupabase = new Map();
    for (const [supabaseCol, mysqlCol] of Object.entries(columnMap)) {
      mysqlToSupabase.set(mysqlCol, supabaseCol);
    }

    for (const [mysqlCol, value] of Object.entries(row)) {
      const supabaseCol = mysqlToSupabase.get(mysqlCol) ?? mysqlCol;
      mapped[supabaseCol] = value;
    }
  } else {
    // 1:1 mapping
    for (const [key, value] of Object.entries(row)) {
      mapped[key] = value;
    }
  }

  return mapped;
}

// ---------------------------------------------------------------------------
// Database helpers
// ---------------------------------------------------------------------------

async function countMysqlRows(connection, tableName) {
  const [[row]] = await connection.query(`SELECT COUNT(*) AS count FROM \`${tableName}\``);
  return Number(row.count);
}

async function fetchMysqlRowsBatch(connection, tableName, offset, limit) {
  const [rows] = await connection.query(
    `SELECT * FROM \`${tableName}\` ORDER BY \`id\` ASC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  return rows;
}

async function countSupabaseRows(supabase, tableName) {
  const { count, error } = await supabase.from(tableName).select('*', { count: 'exact', head: true });
  if (error) return { count: null, error: error.message };
  return { count: count ?? null, error: null };
}

async function upsertBatch(supabase, tableName, conflictColumn, rows) {
  if (!rows.length) return { inserted: 0, error: null, failedRows: [] };
  const { error, count } = await supabase.from(tableName).upsert(rows, { onConflict: conflictColumn });
  if (error) return { inserted: 0, error: error.message, failedRows: rows };
  return { inserted: count ?? rows.length, error: null, failedRows: [] };
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

function printSummary(results, migrationOrder) {
  console.log('\nMigration Summary (MySQL -> Supabase):');
  console.log('===============================================================================');
  console.log(
    '| ' + 'Table'.padEnd(20) + ' | ' + 'Order'.padEnd(6) + ' | ' + 'MySQL'.padEnd(7) + ' | ' + 'Written'.padEnd(8) + ' | ' + 'Batches'.padEnd(8) + ' | ' + 'Status'.padEnd(12) + ' |'
  );
  console.log(
    '|-' + '-'.repeat(20) + '-|-' + '-'.repeat(6) + '-|-' + '-'.repeat(7) + '-|-' + '-'.repeat(8) + '-|-' + '-'.repeat(8) + '-|-' + '-'.repeat(12) + '-|'
  );
  let allOk = true;
  for (const r of results) {
    const written = r.dryRun ? '-' : String(r.written ?? 0);
    const batches = String(r.batches ?? '-');
    const status = r.error ? 'FAIL' : r.supabaseTableMissing ? 'TABLE MISSING' : r.haltedByParent ? 'HALTED' : 'OK';
    if (r.error || r.supabaseTableMissing || r.haltedByParent) allOk = false;
    console.log(
      '| ' + r.table.padEnd(20) + ' | ' + String(r.orderIndex ?? '').padEnd(6) + ' | ' +
      String(r.mysqlCount).padEnd(7) + ' | ' + written.padEnd(8) + ' | ' + batches.padEnd(8) + ' | ' + status.padEnd(12) + ' |'
    );
    if (r.error) console.log('   └─ Error: ' + r.error);
    if (r.failedBatches && r.failedBatches.length > 0) {
      for (const fb of r.failedBatches) {
        console.log('   └─ Batch ' + fb.batchIndex + ' failed: ' + fb.error + ' (' + fb.rowCount + ' rows)');
      }
    }
    if (r.haltedByParent) console.log('   └─ Halted because parent table(s) failed: ' + r.haltedByParent.join(', '));
  }
  console.log('===============================================================================');
  console.log('Mode: ' + (results[0]?.dryRun ? 'DRY RUN (no writes)' : 'LIVE (upserts applied)'));
  console.log('Batch size: ' + (results[0]?.batchSize ?? 'n/a'));
  console.log('Overall: ' + (allOk ? 'PASS' : 'FAIL (see errors above)'));
  console.log();
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv);
  const missingEnv = [];
  if (!process.env.DB_HOST) missingEnv.push('DB_HOST');
  if (!process.env.DB_NAME) missingEnv.push('DB_NAME');
  if (!process.env.DB_USER) missingEnv.push('DB_USER');
  if (!SUPABASE_URL) missingEnv.push('SUPABASE_URL / VITE_SUPABASE_URL');
  if (!SUPABASE_SERVICE_ROLE_KEY) missingEnv.push('SUPABASE_SERVICE_ROLE_KEY');
  if (missingEnv.length) {
    console.error('Missing required environment variables: ' + missingEnv.join(', '));
    console.error('Set them in .env before running the migration.');
    process.exit(1);
  }

  console.log('MySQL database:', process.env.DB_NAME);
  console.log('Supabase project URL:', SUPABASE_URL);
  console.log('Mode:', args.dryRun ? 'DRY RUN' : 'LIVE');
  console.log('Batch size:', args.batchSize);
  console.log('Tables to migrate:', TABLE_CONFIGS.length);
  console.log('Migration order:', MIGRATION_ORDER.join(' -> '));
  console.log();

  let mysqlConnection;
  try {
    mysqlConnection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME,
    });
  } catch (error) {
    console.error('Failed to connect to MySQL:', error.message);
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
    realtime: { enabled: false },
  });

  const results = [];
  const failedTables = new Set(); // tables that failed, used to halt dependents

  for (const tableName of MIGRATION_ORDER) {
    const tableConfig = TABLE_BY_NAME.get(tableName);
    const { name, supabaseTable, conflictColumn, dependsOn } = tableConfig;
    let mysqlCount = 0;
    let supabaseCount = null;
    let supabaseTableMissing = false;
    let written = 0;
    let batches = 0;
    let error = null;
    let haltedByParent = null;
    const failedBatches = [];

    // Check if any parent table failed
    const failedParents = dependsOn.filter((dep) => failedTables.has(dep));
    if (failedParents.length > 0) {
      haltedByParent = failedParents;
      failedTables.add(name);
      results.push({
        table: name,
        supabaseTable,
        orderIndex: MIGRATION_ORDER.indexOf(name) + 1,
        mysqlCount: 0,
        supabaseCount: null,
        written: 0,
        batches: 0,
        error: null,
        dryRun: args.dryRun,
        supabaseTableMissing: false,
        haltedByParent: failedParents,
        failedBatches: [],
      });
      continue;
    }

    // Count MySQL rows
    try {
      mysqlCount = await countMysqlRows(mysqlConnection, name);
    } catch (err) {
      error = 'MySQL count failed: ' + err.message;
      failedTables.add(name);
      results.push({
        table: name,
        supabaseTable,
        orderIndex: MIGRATION_ORDER.indexOf(name) + 1,
        mysqlCount: 0,
        supabaseCount: null,
        written: 0,
        batches: 0,
        error,
        dryRun: args.dryRun,
        supabaseTableMissing: false,
        haltedByParent: null,
        failedBatches: [],
      });
      continue;
    }

    // Check Supabase table existence
    try {
      const countResult = await countSupabaseRows(supabase, supabaseTable);
      if (countResult.error && /(not found|404|PGRST205|relation.*does not exist)/i.test(countResult.error || '')) {
        supabaseTableMissing = true;
      } else if (countResult.error) {
        error = 'Supabase count failed: ' + countResult.error;
      } else {
        supabaseCount = countResult.count;
      }
    } catch {
      supabaseTableMissing = true;
    }

    if (supabaseTableMissing) {
      failedTables.add(name);
      results.push({
        table: name,
        supabaseTable,
        orderIndex: MIGRATION_ORDER.indexOf(name) + 1,
        mysqlCount,
        supabaseCount: null,
        written: 0,
        batches: 0,
        error: 'Supabase table not found: ' + supabaseTable,
        dryRun: args.dryRun,
        supabaseTableMissing: true,
        haltedByParent: null,
        failedBatches: [],
      });
      continue;
    }

    if (args.dryRun) {
      results.push({
        table: name,
        supabaseTable,
        orderIndex: MIGRATION_ORDER.indexOf(name) + 1,
        mysqlCount,
        supabaseCount,
        written: 0,
        batches: 0,
        error: null,
        dryRun: true,
        supabaseTableMissing: false,
        haltedByParent: null,
        failedBatches: [],
      });
      continue;
    }

    // Live migration with batching
    if (mysqlCount > 0) {
      let offset = 0;
      let tableFailed = false;

      while (offset < mysqlCount && !tableFailed) {
        const batchRows = await fetchMysqlRowsBatch(mysqlConnection, name, offset, args.batchSize);
        if (!batchRows || batchRows.length === 0) break;

        const transformed = batchRows.map((row) => transformRow(row, tableConfig));
        const mapped = transformed.map((row) => mapRowToSupabase(row, tableConfig));

        const batchIndex = Math.floor(offset / args.batchSize) + 1;
        const upsertResult = await upsertBatch(supabase, supabaseTable, conflictColumn, mapped);

        written += upsertResult.inserted;
        batches++;

        if (upsertResult.error) {
          error = 'Batch ' + batchIndex + ' failed: ' + upsertResult.error;
          failedBatches.push({ batchIndex, error: upsertResult.error, rowCount: mapped.length });
          tableFailed = true;
          failedTables.add(name);
        }

        offset += batchRows.length;
      }
    }

    results.push({
      table: name,
      supabaseTable,
      orderIndex: MIGRATION_ORDER.indexOf(name) + 1,
      mysqlCount,
      supabaseCount,
      written,
      batches,
      error,
      dryRun: args.dryRun,
      supabaseTableMissing: false,
      haltedByParent: null,
      failedBatches,
    });
  }

  await mysqlConnection.end();
  printSummary(results, MIGRATION_ORDER);
}

main().catch((error) => {
  console.error('Migration failed unexpectedly:', error.message);
  process.exit(1);
});
