const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    }
};

const req = http.request(options, (res) => {
    let rawData = '';
    res.on('data', (chunk) => rawData += chunk);
    res.on('end', () => {
        const cookies = res.headers['set-cookie'];
        let token = '';
        if (cookies) {
            token = cookies[0].split(';')[0].split('=')[1];
            console.log('Got cookie token:', token);
        }

        let authHeader = res.headers['authorization'] || '';
        if (!token && authHeader) {
            token = authHeader.split(' ')[1];
            console.log('Got header token:', token);
        }

        const data = JSON.parse(rawData);
        if (data.token) {
            token = data.token;
            console.log('Got json token:', token);
        }

        // now get users
        const getOpts = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/users',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Cookie': `token=${token}`
            }
        };

        const getReq = http.request(getOpts, (getRes) => {
            let usersData = '';
            getRes.on('data', c => usersData += c);
            getRes.on('end', () => {
                const users = JSON.parse(usersData);
                console.log('Users:', users.map(u => u.username));

                const target = users.find(u => u.username !== 'admin');
                if (target) {
                    console.log('Deleting user', target.id);
                    const delOpts = {
                        hostname: 'localhost',
                        port: 3000,
                        path: `/api/users/${target.id}`,
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Cookie': `token=${token}`
                        }
                    };

                    const delReq = http.request(delOpts, (delRes) => {
                        let delResponse = '';
                        delRes.on('data', c => delResponse += c);
                        delRes.on('end', () => {
                            console.log('Delete response status:', delRes.statusCode);
                            console.log('Delete response:', delResponse);
                        });
                    });
                    delReq.end();
                }
            });
        });
        getReq.end();
    });
});

req.write(JSON.stringify({ username: 'admin', password: 'Admin@123' }));
req.end();
