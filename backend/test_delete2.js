(async () => {
    try {
        const res = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'Admin@123' })
        });
        const data = await res.json();
        const cookies = res.headers.get('set-cookie');

        const res2 = await fetch('http://localhost:3000/api/users', {
            headers: { Cookie: cookies }
        });
        const users = await res2.json();

        const devopsUser = users.find(u => u.username === 'devops');
        if (!devopsUser) return console.log("No devops user found");

        console.log(`Attempting to delete user ${devopsUser.id}`);
        const res3 = await fetch(`http://localhost:3000/api/users/${devopsUser.id}`, {
            method: 'DELETE',
            headers: { Cookie: cookies }
        });

        console.log("Delete status:", res3.status, await res3.text());
    } catch (e) { console.error(e) }
})();
