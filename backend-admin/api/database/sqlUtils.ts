const crypto = require('crypto');
const { getKnex, getProviderName } = require('./provider');

function generateUuid() {
  return crypto.randomUUID();
}

function nowIso() {
  return new Date().toISOString();
}

function toDbTimestamp(value = new Date()) {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const provider = getProviderName();
  if (provider === 'sqlite') return date.toISOString();
  if (provider === 'mysql') {
    return date.toISOString().slice(0, 23).replace('T', ' ');
  }
  return date;
}

function parseJson(value, fallback = null) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  try {
    return JSON.parse(trimmed);
  } catch {
    return fallback;
  }
}

function toDbJson(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function toDbArray(value) {
  if (value === undefined || value === null) return null;
  const arr = Array.isArray(value) ? value : [value];
  const provider = getProviderName();
  if (provider === 'postgres') return arr;
  return JSON.stringify(arr);
}

function fromDbArray(value, fallback = []) {
  if (value === undefined || value === null) return fallback;
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseJson(value, null);
    if (Array.isArray(parsed)) return parsed;
    if (value.startsWith('{') && value.endsWith('}')) {
      return value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^"|"$/g, ''))
        .filter(Boolean);
    }
    return value ? [value] : fallback;
  }
  return fallback;
}

function toDbBoolean(value) {
  if (value === undefined || value === null) return null;
  const boolVal = Boolean(value);
  if (getProviderName() === 'sqlite') return boolVal ? 1 : 0;
  return boolVal;
}

function fromDbBoolean(value) {
  return Boolean(value);
}

function applyIlike(qb, column, pattern) {
  return qb.whereRaw(`LOWER(${column}) LIKE LOWER(?)`, [pattern]);
}

async function insertAndReturn(db, table, values, idColumn = 'id') {
  const provider = getProviderName();
  const payload = { ...values };
  if (idColumn && payload[idColumn] === undefined) {
    payload[idColumn] = generateUuid();
  }

  if (provider === 'mysql') {
    const [insertedId] = await db(table).insert(payload);
    const lookupId = payload[idColumn] !== undefined ? payload[idColumn] : insertedId;
    if (lookupId !== undefined && idColumn) {
      return db(table).where({ [idColumn]: lookupId }).first();
    }
    return payload;
  }

  const rows = await db(table).insert(payload).returning('*');
  if (rows && rows[0]) return rows[0];
  if (idColumn && payload[idColumn] !== undefined) {
    return db(table).where({ [idColumn]: payload[idColumn] }).first();
  }
  return payload;
}

async function insertManyAndReturn(db, table, rowsList, idColumn = 'id') {
  if (!rowsList || rowsList.length === 0) return [];
  const provider = getProviderName();
  const prepared = rowsList.map((row) => {
    const copy = { ...row };
    if (idColumn && copy[idColumn] === undefined) {
      copy[idColumn] = generateUuid();
    }
    return copy;
  });

  if (provider === 'mysql') {
    await db(table).insert(prepared);
    if (idColumn) {
      const ids = prepared.map((r) => r[idColumn]).filter(Boolean);
      if (ids.length) return db(table).whereIn(idColumn, ids);
    }
    return prepared;
  }

  const inserted = await db(table).insert(prepared).returning('*');
  return inserted && inserted.length ? inserted : prepared;
}

async function updateAndReturn(db, table, whereClause, values) {
  const provider = getProviderName();
  if (provider === 'mysql') {
    await db(table).where(whereClause).update(values);
    return db(table).where(whereClause).first();
  }
  const rows = await db(table).where(whereClause).update(values).returning('*');
  return rows && rows[0] ? rows[0] : db(table).where(whereClause).first();
}

async function upsertRow(db, table, values, conflictColumn, insertIdColumn = null) {
  const existing = await db(table).where({ [conflictColumn]: values[conflictColumn] }).first();
  if (existing) {
    return updateAndReturn(db, table, { [conflictColumn]: values[conflictColumn] }, values);
  }
  return insertAndReturn(db, table, values, insertIdColumn || (conflictColumn === 'id' ? 'id' : null));
}

function runTransaction(fn) {
  return getKnex().transaction(fn);
}

module.exports = {
  applyIlike,
  fromDbArray,
  fromDbBoolean,
  generateUuid,
  insertAndReturn,
  insertManyAndReturn,
  nowIso,
  parseJson,
  runTransaction,
  toDbArray,
  toDbBoolean,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
  upsertRow,
};
