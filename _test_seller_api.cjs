const http = require('http');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const reqOpts = {
      hostname: '127.0.0.1',
      port: 3001,
      path,
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: 5000,
    };
    if (options.body) {
      reqOpts.headers['Content-Type'] = 'application/json';
      reqOpts.headers['Content-Length'] = Buffer.byteLength(options.body);
    }
    const req = http.request(reqOpts, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body: data });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function main() {
  try {
    console.log('=== Health Check ===');
    const health = await request('/api/health');
    console.log('Status:', health.status);
    console.log('Body:', health.body);

    console.log('\n=== Seller Login ===');
    const login = await request('/api/seller/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'seller.rfq.test@example.com', password: 'password123' }),
    });
    console.log('Status:', login.status);
    console.log('Body:', login.body);
    console.log('Set-Cookie:', login.headers['set-cookie']);

    if (login.status === 200) {
      const cookie = login.headers['set-cookie'];
      const cookieHeader = cookie ? { Cookie: cookie[0].split(';')[0] } : {};

      console.log('\n=== Auth Me ===');
      const me = await request('/api/auth/me', { headers: cookieHeader });
      console.log('Status:', me.status);
      console.log('Body:', me.body);

      console.log('\n=== Seller Profile ===');
      const profile = await request('/api/seller/profile', { headers: cookieHeader });
      console.log('Status:', profile.status);
      console.log('Body:', profile.body);

      console.log('\n=== Seller Products ===');
      const products = await request('/api/seller/products', { headers: cookieHeader });
      console.log('Status:', products.status);
      console.log('Body:', products.body);

      console.log('\n=== Seller Orders ===');
      const orders = await request('/api/seller/orders', { headers: cookieHeader });
      console.log('Status:', orders.status);
      console.log('Body:', orders.body);

      console.log('\n=== Seller Inventory ===');
      const inventory = await request('/api/seller/inventory', { headers: cookieHeader });
      console.log('Status:', inventory.status);
      console.log('Body:', inventory.body);

      console.log('\n=== Seller Analytics ===');
      const analytics = await request('/api/seller/analytics', { headers: cookieHeader });
      console.log('Status:', analytics.status);
      console.log('Body:', analytics.body);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

main();
