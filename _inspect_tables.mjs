import mysql from 'mysql2/promise';

(async () => {
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'Saquib2006@',
    database: 'construction_marketplace',
  });
  for (const t of ['users', 'coupons', 'notifications', 'orders', 'order_items', 'sellers', 'products', 'addresses']) {
    const [cols] = await conn.query('DESCRIBE ' + conn.escapeId(t));
    console.log('\n=== ' + t + ' ===');
    console.table(cols);
  }
  for (const t of ['users', 'coupons', 'notifications', 'orders', 'order_items', 'sellers', 'products', 'addresses']) {
    const [[row]] = await conn.query('SELECT COUNT(*) AS c FROM ' + conn.escapeId(t));
    console.log(t + ' count:', row.c);
  }
  await conn.end();
})().catch((e) => console.error('ERR', e.message));
