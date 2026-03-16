const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const fetchOptions = (method, body = null) => {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include'
    };
    if (body) options.body = JSON.stringify(body);
    return options;
};

const handleResponse = async (response) => {
    if (!response.ok) throw new Error((await response.json()).error);
    return await response.json();
};

export const login = async (username, password) => {
    return handleResponse(await fetch(`${API_URL}/auth/login`, fetchOptions('POST', { username, password })));
};

export const forgotPassword = async (username) => {
    return handleResponse(await fetch(`${API_URL}/auth/forgot-password`, fetchOptions('POST', { username })));
};

export const changePassword = async (tempToken, newPassword) => {
    return handleResponse(await fetch(`${API_URL}/auth/change-password`, fetchOptions('POST', { tempToken, newPassword })));
};

export const logout = async () => {
    return handleResponse(await fetch(`${API_URL}/auth/logout`, fetchOptions('POST')));
};

export const unlockUser = async (username) => {
    return handleResponse(await fetch(`${API_URL}/auth/unlock`, fetchOptions('POST', { username })));
};

export const createSecret = async (secretData) => {
    return handleResponse(await fetch(`${API_URL}/secrets`, fetchOptions('POST', secretData)));
};

export const listSecrets = async () => {
    return handleResponse(await fetch(`${API_URL}/secrets`, fetchOptions('GET')));
};

export const getSecret = async (id) => {
    return handleResponse(await fetch(`${API_URL}/secrets/${id}`, fetchOptions('GET')));
};

export const getAuditLogs = async () => {
    return handleResponse(await fetch(`${API_URL}/audit`, fetchOptions('GET')));
};

export const rotateSecret = async (id, newValue) => {
    return handleResponse(await fetch(`${API_URL}/secrets/${id}/rotate`, fetchOptions('PUT', { newValue })));
};

export const updateSecret = async (id, secretData) => {
    return handleResponse(await fetch(`${API_URL}/secrets/${id}`, fetchOptions('PUT', secretData)));
};

export const deleteSecret = async (id) => {
    return handleResponse(await fetch(`${API_URL}/secrets/${id}`, fetchOptions('DELETE')));
};

export const createUser = async (userData) => {
    return handleResponse(await fetch(`${API_URL}/users`, fetchOptions('POST', userData)));
};

export const getUsers = async () => {
    return handleResponse(await fetch(`${API_URL}/users`, fetchOptions('GET')));
};

export const deleteUser = async (id) => {
    return handleResponse(await fetch(`${API_URL}/users/${id}`, fetchOptions('DELETE')));
};

export const getLockedUsers = async () => {
    return handleResponse(await fetch(`${API_URL}/users/locked`, fetchOptions('GET')));
};

export const getResetRequests = async () => {
    return handleResponse(await fetch(`${API_URL}/users/reset-requests`, fetchOptions('GET')));
};

export const bulkCreateUsers = async (usersData) => {
    return handleResponse(await fetch(`${API_URL}/users/bulk-create`, fetchOptions('POST', { users: usersData })));
};

export const resetUserPassword = async (id) => {
    return handleResponse(await fetch(`${API_URL}/users/${id}/reset`, fetchOptions('POST')));
};

export const rejectResetRequest = async (id) => {
    return handleResponse(await fetch(`${API_URL}/users/${id}/reject-reset`, fetchOptions('POST')));
};

export const executeProxyRequest = async (proxyData) => {
    return handleResponse(await fetch(`${API_URL}/proxy/execute`, fetchOptions('POST', proxyData)));
};

export const logConsoleAccess = async () => {
    return handleResponse(await fetch(`${API_URL}/proxy/log-access`, fetchOptions('POST')));
};
