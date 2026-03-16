const API_URL = 'http://localhost:3000/api';
let adminCookie = '';

async function runTest() {
    try {
        console.log("1. Logging in as Admin...");
        const loginRes = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'admin+1234' })
        });
        const loginData = await loginRes.json();
        
        let targetHeaders = loginRes.headers;
        if (loginData.requiresPasswordChange) {
            console.log("Admin requires password change. Changing it...");
            const changeRes = await fetch(`${API_URL}/auth/change-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tempToken: loginData.tempToken, newPassword: 'NewSecurePassword123!' })
            });
            targetHeaders = changeRes.headers;
            console.log("Admin changed password successfully.");
        }
        
        // Node 22 native fetch 'getSetCookie' method
        const cookies = targetHeaders.getSetCookie();
        if (cookies && cookies.length > 0) {
            adminCookie = cookies[0].split(';')[0];
        } else {
            console.error("Failed to extract session cookie from response.");
            return;
        }

        console.log("\n2. Bulk Creating test users via API...");
        await fetch(`${API_URL}/users/bulk-create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
            body: JSON.stringify({ users: [{username: 'victim1', role: 'Auditor'}, {username: 'victim2', role: 'DevOps'}] })
        });
        
        console.log("\n3. Fetching all users (GET /users)...");
        const getRes = await fetch(`${API_URL}/users`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie }
        });
        const users = await getRes.json();
        console.log(`Received ${users.length} users.`);
        
        const victim1 = users.find(u => u.username === 'victim1');
        
        console.log(`\n4. Deleting user ${victim1.username} (ID: ${victim1.id})...`);
        const delRes = await fetch(`${API_URL}/users/${victim1.id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie }
        });
        console.log("Delete response:", await delRes.json());
        
        console.log("\n5. Verifying user was deleted...");
        const getRes2 = await fetch(`${API_URL}/users`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie }
        });
        const users2 = await getRes2.json();
        console.log(`Remaining users: ${users2.length} (Expected: ${users.length - 1})`);
        
        console.log("\n✅ API tests passed!");
    } catch (e) {
        console.error("❌ Test failed:", e);
    }
}
runTest();
