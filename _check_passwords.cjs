const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function main() {
  const pool = mysql.createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'Saquib2006@',
    database: 'construction_marketplace',
  });
  try {
    const [users] = await pool.query("SELECT id, name, email, role, password FROM users WHERE role = 'seller'");
    console.log('Seller users:', JSON.stringify(users, null, 2));

    // Try common passwords
    const commonPasswords = ['password123', 'Password123', 'seller123', 'Seller123', 'admin123', 'test123', '123456', 'password'];
    for (const user of users) {
      console.log(`\nTesting passwords for ${user.email}:`);
      for (const pw of commonPasswords) {
        const match = await bcrypt.compare(pw, user.password);
        if (match) console.log(`  MATCH: ${pw}`);
      }
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

main();
