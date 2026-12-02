const mysql = require('mysql2/promise');

async function main() {
  const pool = mysql.createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'Saquib2006@',
    database: 'construction_marketplace',
  });
  try {
    // Check sellers table exists
    const [tables] = await pool.query("SHOW TABLES LIKE 'sellers'");
    console.log('Sellers table exists:', tables.length > 0);

    if (tables.length > 0) {
      const [count] = await pool.query('SELECT COUNT(*) AS total FROM sellers');
      console.log('Seller count:', count[0].total);

      const [rows] = await pool.query('SELECT id, user_id, business_name, phone, gst_number, business_address, status, created_at FROM sellers LIMIT 20');
      console.log('Seller rows:', JSON.stringify(rows, null, 2));
    }

    // Check users with seller role
    const [sellerUsers] = await pool.query("SELECT id, name, email, role FROM users WHERE role = 'seller' LIMIT 20");
    console.log('Seller users:', JSON.stringify(sellerUsers, null, 2));

    // Check all users count by role
    const [roleCounts] = await pool.query("SELECT role, COUNT(*) AS cnt FROM users GROUP BY role");
    console.log('User role counts:', JSON.stringify(roleCounts, null, 2));

    // Check sellers joined with users
    const [joined] = await pool.query(`
      SELECT u.id AS userId, u.name, u.email, u.role,
             s.id AS sellerId, s.business_name, s.status
      FROM users u
      JOIN sellers s ON s.user_id = u.id
      WHERE u.role = 'seller'
    `);
    console.log('Seller+user joined:', JSON.stringify(joined, null, 2));

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

main();
