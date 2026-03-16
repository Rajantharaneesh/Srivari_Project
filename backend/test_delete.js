const fetch = require('node-fetch');

(async () => {
  try {
    const res = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Admin@123' })
    });
    const data = await res.json();
    console.log("Login:", data);
    const token = data.token; // or cookie
    if (!token) console.log("Cookies?", res.headers.raw()['set-cookie']);

    // Get users
    const Cookie = res.headers.raw()['set-cookie'][0];
    const res2 = await fetch('http://localhost:3000/api/users', {
      headers: { Cookie }
    });
    const users = await res2.json();
    console.log("Users:", users);

    const devopsUser = users.find(u => u.username !== 'admin');
    if (!devopsUser) return console.log("No user to delete");
    
    // Attempt to delete
    console.log(`Attempting to delete user ${devopsUser.id}`);
    const res3 = await fetch(`http://localhost:3000/api/users/${devopsUser.id}`, {
      method: 'DELETE',
      headers: { Cookie } // auth requires cookie usually
    });
    const body = await res3.text();
    console.log("Delete status:", res3.status, body);
  } catch(e) { console.error(e) }
})();
