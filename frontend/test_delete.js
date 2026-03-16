const { login, deleteUser, getUsers } = require('./services/api.js');

(async () => {
    try {
        console.log('Logging in as admin...');
        // We can't easily use fetch from node without polyfill or using node native fetch (Node 18+)
        // Let's just use native fetch if available
        const res = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'Admin@123' })
        });

        let token = '';
        const cookies = res.headers.get('set-cookie');
        if (cookies) {
            token = cookies.split(';')[0].split('=')[1];
            console.log('Got token:', token);
        }

        // Let's just check the DB directly to see if it's there
        const User = require('../backend/src/models/User');
        const users = await User.findAll();
        console.log("Users in DB:", users.map(u => ({ id: u.id, username: u.username })));

        // Try deleting a user
        const targetUser = users.find(u => u.username !== 'admin');
        if (targetUser) {
            console.log(`Attempting to delete user ${targetUser.id} (${targetUser.username}) directly via backend controller...`);
            // We can just invoke the controller function by mocking req and res
            const userController = require('../backend/src/controllers/userController');

            const req = {
                params: { id: targetUser.id },
                user: { id: users.find(u => u.username === 'admin').id },
                ip: '127.0.0.1'
            };

            const resMock = {
                status: (code) => ({
                    json: (data) => console.log(`RESPONSE [${code}]:`, data)
                }),
                json: (data) => console.log(`RESPONSE [200]:`, data)
            };

            await userController.deleteUser(req, resMock);

            const usersAfter = await User.findAll();
            console.log("Users in DB after delete:", usersAfter.map(u => ({ id: u.id, username: u.username })));
        } else {
            console.log("No other users to delete.");
        }

    } catch (e) {
        console.error(e);
    }
    process.exit(0);
})();
