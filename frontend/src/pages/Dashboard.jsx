import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Plus, Search, Eye, Key, ShieldCheck, Unlock, Sun, Moon, RefreshCw, List, Users, CheckCircle, Upload, User, Trash2, FileUp, XCircle, Edit, ShieldAlert, Terminal, Code, Cpu, Database, Activity } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { listSecrets, createSecret, getSecret, unlockUser, logout, getAuditLogs, rotateSecret, getUsers, deleteUser, getResetRequests, resetUserPassword, createUser, bulkCreateUsers, rejectResetRequest, getLockedUsers, updateSecret, deleteSecret, executeProxyRequest, logConsoleAccess } from '../services/api';

export default function Dashboard() {
    const [secrets, setSecrets] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showRotateModal, setShowRotateModal] = useState(false);
    const [rotateSecretId, setRotateSecretId] = useState(null);
    const [rotateValue, setRotateValue] = useState('');
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
    const [newSecret, setNewSecret] = useState({ name: '', type: 'API_KEY', value: '', description: '' });
    const [decryptedValue, setDecryptedValue] = useState(null);
    const [unlockUsername, setUnlockUsername] = useState('');
    const [notification, setNotification] = useState(null);
    const [users, setUsers] = useState([]);
    const [lockedUsers, setLockedUsers] = useState([]);
    const [auditFilter, setAuditFilter] = useState('');
    const [resetRequests, setResetRequests] = useState([]);
    const [newEmployee, setNewEmployee] = useState({ username: '', role: 'DevOps' });
    const [isDragging, setIsDragging] = useState(false);
    const [showEditSecretModal, setShowEditSecretModal] = useState(false);
    const [editSecretData, setEditSecretData] = useState({ id: null, name: '', type: '', description: '' });
    const [activeTab, setActiveTab] = useState('secrets');
    const [selectedUserForAudit, setSelectedUserForAudit] = useState(null);
    const [proxyData, setProxyData] = useState({ secretId: '', targetUrl: '', method: 'POST', headers: '{\n  "Authorization": "Bearer {{SECRET_VALUE}}"\n}', body: '{}' });
    const [proxyResponse, setProxyResponse] = useState(null);
    const [isProxyLoading, setIsProxyLoading] = useState(false);
    const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: null });
    const navigate = useNavigate();
    const location = useLocation();
    const role = localStorage.getItem('role');

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    useEffect(() => {
        loadSecrets();
        if (role === 'Admin' || role === 'Auditor') {
            loadAuditLogs();
            loadUsers();
            loadLockedUsersList();
        }
        if (role === 'Admin') {
            loadResetRequests();
        }
        if (location.state?.showLoginToast) {
            showNotification('success', 'Login successful!');
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location]);

    useEffect(() => {
        if (activeTab === 'developer') {
            logConsoleAccess().catch(err => console.error('Audit failed:', err));
        }
    }, [activeTab]);

    const loadSecrets = async () => {
        try {
            const data = await listSecrets();
            setSecrets(data);
        } catch (err) {
            if (err.message.includes('token') || err.message.includes('Access denied')) handleLogout();
        }
    };

    const loadAuditLogs = async () => {
        try {
            const data = await getAuditLogs();
            setAuditLogs(data);
        } catch (err) {
            console.error(err);
        }
    };

    const loadResetRequests = async () => {
        try {
            const data = await getResetRequests();
            setResetRequests(data);
        } catch (err) {
            console.error('Failed to load reset requests', err);
        }
    };

    const handleLogout = async () => {
        try { await logout(); } catch (err) { }
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('role');
        navigate('/login');
    };

    const loadUsers = async () => {
        try {
            const data = await getUsers();
            setUsers(data);
        } catch (err) {
            console.error('Failed to load users', err);
        }
    };

    const loadLockedUsersList = async () => {
        try {
            const data = await getLockedUsers();
            setLockedUsers(data);
        } catch (err) {
            console.error('Failed to load locked users', err);
        }
    };

    const handleDeleteUser = async (id, username) => {
        setConfirmModal({
            show: true,
            title: 'Revoke User Access',
            message: `Are you sure you want to permanently delete the user "${username}"? This action will immediately revoke all their secure vault access.`,
            onConfirm: async () => {
                try {
                    const res = await deleteUser(id);
                    showNotification('success', res.message);
                    loadUsers();
                } catch (err) {
                    showNotification('error', err.message);
                }
            }
        });
    };

    const handleApproveReset = async (id) => {
        try {
            const res = await resetUserPassword(id);
            showNotification('success', res.message);
            loadResetRequests();
        } catch (err) {
            showNotification('error', err.message);
        }
    };

    const handleRejectReset = async (id) => {
        try {
            const res = await rejectResetRequest(id);
            showNotification('success', res.message);
            loadResetRequests();
        } catch (err) {
            showNotification('error', err.message);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await createUser(newEmployee);
            showNotification('success', `User ${newEmployee.username} created with default password.`);
            setNewEmployee({ username: '', role: 'DevOps' });
            loadUsers();
        } catch (err) {
            showNotification('error', err.message);
        }
    };

    const processBulkData = async (data) => {
        try {
            const res = await bulkCreateUsers(data);
            if (res.errors && res.errors.length > 0) {
                showNotification('error', `Bulk created with some errors: ${res.errors.join(', ')}`);
            } else {
                showNotification('success', res.message);
            }
            loadUsers();
        } catch (err) {
            showNotification('error', 'Server error during bulk creation: ' + err.message);
        }
    };

    const handleFileUpload = (file) => {
        const fileExtension = file.name.split('.').pop().toLowerCase();
        if (fileExtension === 'csv') {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => processBulkData(results.data),
                error: (err) => showNotification('error', `CSV Parse Error: ${err.message}`)
            });
        } else if (fileExtension === 'xlsx') {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = e.target.result;
                    const workbook = XLSX.read(data, { type: 'binary' });
                    const firstSheetName = workbook.SheetNames[0];
                    const json = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName]);
                    processBulkData(json);
                } catch (err) {
                    showNotification('error', `Excel Parse Error: ${err.message}`);
                }
            };
            reader.readAsBinaryString(file);
        } else if (fileExtension === 'json') {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const json = JSON.parse(e.target.result);
                    processBulkData(json);
                } catch (err) {
                    showNotification('error', `JSON Parse Error: ${err.message}`);
                }
            };
            reader.readAsText(file);
        } else {
            showNotification('error', 'Unsupported file type.');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
    };

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) handleFileUpload(e.target.files[0]);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await createSecret(newSecret);
            setShowModal(false);
            setNewSecret({ name: '', type: 'DB_PASSWORD', value: '', description: '' });
            loadSecrets();
            showNotification('success', 'Secret stored successfully!');
        } catch (err) {
            showNotification('error', err.message);
        }
    };

    const showNotification = (type, message) => {
        setNotification({ type, message });
        setTimeout(() => setNotification(null), 5000);
    };

    const handleDecrypt = async (id) => {
        try {
            const data = await getSecret(id);
            setDecryptedValue(data.value);
            setTimeout(() => setDecryptedValue(null), 10000);
        } catch (err) {
            showNotification('error', 'Access Denied: ' + err.message);
        }
    };

    const handleProxyExecute = async (e) => {
        e.preventDefault();
        setIsProxyLoading(true);
        setProxyResponse(null);
        try {
            const payload = {
                ...proxyData,
                headers: JSON.parse(proxyData.headers),
                body: JSON.parse(proxyData.body)
            };
            const res = await executeProxyRequest(payload);
            setProxyResponse(res);
            showNotification('success', 'Proxy execution successful!');
        } catch (err) {
            setProxyResponse({ error: err.message });
            showNotification('error', `Proxy failed: ${err.message}`);
        } finally {
            setIsProxyLoading(false);
        }
    };

    const handleUnlock = async (username) => {
        try {
            const data = await unlockUser(username);
            showNotification('success', data.message);
            loadLockedUsersList();
        } catch (err) {
            showNotification('error', `Error Unlocking User: ${err.message}`);
        }
    };

    const handleRotate = async (e) => {
        e.preventDefault();
        try {
            const data = await rotateSecret(rotateSecretId, rotateValue);
            showNotification('success', data.message);
            setShowRotateModal(false);
            setRotateValue('');
            loadSecrets();
        } catch (err) {
            showNotification('error', `Error Rotating Secret: ${err.message}`);
        }
    };

    const handleEditSecret = async (e) => {
        e.preventDefault();
        try {
            const res = await updateSecret(editSecretData.id, editSecretData);
            showNotification('success', res.message);
            setShowEditSecretModal(false);
            loadSecrets();
        } catch (err) {
            showNotification('error', err.message);
        }
    };

    const handleDeleteSecret = async (id) => {
        setConfirmModal({
            show: true,
            title: 'Delete Secret',
            message: 'Are you sure you want to permanently delete this secret? This action cannot be undone and it will be wiped from secure storage.',
            onConfirm: async () => {
                try {
                    const res = await deleteSecret(id);
                    showNotification('success', res.message);
                    loadSecrets();
                } catch (err) {
                    showNotification('error', err.message);
                }
            }
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-300">
            {/* Navbar */}
            <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-6 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center space-x-3 group">
                        <div className="p-2 bg-blue-600 rounded-lg group-hover:scale-110 transition-transform">
                            <ShieldCheck className="text-white w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
                            VAULT
                        </h1>
                    </div>
                    <div className="flex items-center space-x-4">
                        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-xs font-bold uppercase tracking-wider">
                            {role}
                        </span>
                        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                        <button onClick={handleLogout} className="flex items-center space-x-2 px-4 py-2.5 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20 rounded-xl transition-all font-semibold">
                            <LogOut className="w-4 h-4" />
                            <span>Exit</span>
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* Dashboard Tabs */}
                <div className="flex space-x-1 mb-8 bg-gray-200/50 dark:bg-gray-800/50 p-1 rounded-xl backdrop-blur-sm w-fit">
                    <button onClick={() => setActiveTab('secrets')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'secrets' ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                        Vault
                    </button>
                    {role === 'Admin' && (
                        <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'users' ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                            Users
                        </button>
                    )}
                    {(role === 'Admin' || role === 'Auditor') && (
                        <button onClick={() => setActiveTab('audit')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'audit' ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                            Audit Logs
                        </button>
                    )}
                    {(role === 'Developer' || role === 'DevOps' || role === 'Automation') && (
                        <button onClick={() => {
                            setActiveTab('developer');
                        }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'developer' ? 'bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                            Dev Console
                        </button>
                    )}
                </div>

                {/* Status Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                    <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-gray-700 group hover:border-blue-500 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl group-hover:scale-110 transition-transform">
                                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <span className="text-xs font-bold text-green-500 flex items-center"><div className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></div> Healthy</span>
                        </div>
                        <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">System Health</h3>
                        <p className="text-2xl font-bold mt-1">99.9%</p>
                    </div>
                    <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-gray-700 group hover:border-emerald-500 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl group-hover:scale-110 transition-transform">
                                <Key className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            </div>
                        </div>
                        <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Total Secrets</h3>
                        <p className="text-2xl font-bold mt-1">{secrets.length}</p>
                    </div>
                    <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-gray-700 group hover:border-amber-500 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-xl group-hover:scale-110 transition-transform">
                                <Database className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            </div>
                        </div>
                        <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Disk Usage</h3>
                        <p className="text-2xl font-bold mt-1">12%</p>
                    </div>
                    <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-gray-700 group hover:border-indigo-500 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl group-hover:scale-110 transition-transform">
                                <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                            </div>
                        </div>
                        <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Next Backup</h3>
                        <p className="text-2xl font-bold mt-1">15d</p>
                    </div>
                </div>

                {/* Conditional Sections */}
                {activeTab === 'secrets' && (
                    <div className="space-y-6 animate-fade-in">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                            <h2 className="text-3xl font-black flex items-center"><Key className="mr-3 w-8 h-8 text-blue-500" /> Secret Vault</h2>
                            {(role === 'Admin' || role === 'Developer') && (
                                <button onClick={() => setShowModal(true)} className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-all">
                                    <Plus className="w-5 h-5" />
                                    <span>Store New Secret</span>
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {secrets.map((secret) => (
                                <div key={secret.id} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-xl hover:border-blue-400 dark:hover:border-blue-500 transition-all group relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                                        {(role === 'Admin' || role === 'Developer') && (
                                            <>
                                                <button onClick={() => { setEditSecretData({ id: secret.id, name: secret.name, type: secret.type, description: secret.description }); setShowEditSecretModal(true); }} className="p-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:text-blue-500"><Edit className="w-4 h-4" /></button>
                                                {role === 'Admin' && (
                                                    <button onClick={() => handleDeleteSecret(secret.id)} className="p-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                    <div className="flex items-center space-x-4 mb-6">
                                        <div className="p-3 bg-blue-600/10 dark:bg-blue-400/10 rounded-xl">
                                            <Unlock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{secret.name}</h3>
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{secret.type}</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 line-clamp-2 h-10">{secret.description || "No description provided for this store item."}</p>
                                    <div className="flex gap-2">
                                        {role !== 'DevOps' && (
                                            <button onClick={() => handleDecrypt(secret.id)} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 rounded-xl transition-all font-bold text-sm">
                                                <Eye className="w-4 h-4" />
                                                <span>Reveal</span>
                                            </button>
                                        )}
                                        {(role === 'Admin' || role === 'Developer') && (
                                            <button onClick={() => { setRotateSecretId(secret.id); setShowRotateModal(true); }} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all font-bold text-sm">
                                                <RefreshCw className="w-4 h-4" />
                                                <span>Rotate</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {secrets.length === 0 && (
                            <div className="text-center py-20 bg-white/50 dark:bg-gray-800/50 rounded-3xl border-2 border-dashed border-gray-300 dark:border-gray-700">
                                <Key className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                                <p className="text-gray-500 dark:text-gray-400 text-lg">Your vault is empty. Securely store your first secret now.</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'users' && role === 'Admin' && (
                    <div className="space-y-8 animate-fade-in">
                        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700 p-8">
                            <h2 className="text-2xl font-black mb-6 flex items-center"><User className="mr-3 text-blue-500" /> New Account</h2>
                            <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <input type="text" placeholder="Employee ID / Username" className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500" value={newEmployee.username} onChange={e => setNewEmployee({ ...newEmployee, username: e.target.value })} required />
                                <select className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500" value={newEmployee.role} onChange={e => setNewEmployee({ ...newEmployee, role: e.target.value })}>
                                    <option value="DevOps">DevOps</option>
                                    <option value="Auditor">Auditor</option>
                                    <option value="Admin">Admin</option>
                                </select>
                                <button type="submit" className="bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors">Grant Access</button>
                            </form>
                            <div className={`mt-8 border-2 border-dashed rounded-2xl p-8 text-center transition-all ${isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-gray-700'}`} onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}>
                                <FileUp className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                <p className="text-gray-500 dark:text-gray-400">Bulk Import Employees (CSV/JSON/XLSX)</p>
                                <input type="file" id="fileInput" className="hidden" accept=".csv,.json,.xlsx" onChange={handleFileSelect} />
                                <button onClick={() => document.getElementById('fileInput').click()} className="mt-4 text-sm font-bold text-blue-600 hover:text-blue-500">Pick Files</button>
                            </div>
                        </div>
                        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <div className="p-6 border-b border-gray-200 dark:border-gray-700"><h2 className="text-xl font-black flex items-center"><Users className="mr-2 text-blue-500" /> Authorized Personnel</h2></div>
                            <table className="w-full text-left">
                                <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs font-bold uppercase tracking-widest text-gray-500">
                                    <tr><th className="px-6 py-4">Username</th><th className="px-6 py-4">Security Role</th><th className="px-6 py-4">Status</th><th className="px-6 py-4">Action</th></tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {users.map(user => (
                                        <tr key={user.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 cursor-pointer ${selectedUserForAudit === user.id ? 'bg-blue-50 dark:bg-blue-900/10 border-l-4 border-blue-500' : ''}`} onClick={() => setSelectedUserForAudit(selectedUserForAudit === user.id ? null : user.id)}>
                                            <td className="px-6 py-4 font-semibold">{user.username}</td>
                                            <td className="px-6 py-4"><span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs">{user.role}</span></td>
                                            <td className="px-6 py-4">{lockedUsers.some(lu => lu.username === user.username) ? <span className="text-red-500 flex items-center font-bold text-xs"><ShieldAlert className="w-3 h-3 mr-1" /> Locked Out</span> : <span className="text-green-500 flex items-center font-bold text-xs"><CheckCircle className="w-3 h-3 mr-1" /> Active</span>}</td>
                                            <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}><button onClick={() => handleDeleteUser(user.id, user.username)} className="text-red-500 hover:text-red-700 transition-colors"><Trash2 className="w-5 h-5" /></button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Departure Security Audit Section */}
                        {selectedUserForAudit && (
                            <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md rounded-2xl border border-red-200 dark:border-red-900/30 p-8 animate-fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <div>
                                        <h2 className="text-2xl font-black flex items-center text-red-600 dark:text-red-400"><ShieldAlert className="mr-3" /> Departure Security Audit</h2>
                                        <p className="text-sm text-gray-500 mt-1">Reviewing potential data exposure for: <b>{users.find(u => u.id === selectedUserForAudit)?.username}</b></p>
                                    </div>
                                    <button onClick={() => setSelectedUserForAudit(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"><XCircle className="w-6 h-6 text-gray-400" /></button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-white dark:bg-gray-950 rounded-xl p-6 border border-gray-100 dark:border-gray-800">
                                        <h3 className="font-bold text-sm uppercase tracking-wider text-gray-400 mb-4">Accessed Secrets (Reveal History)</h3>
                                        <div className="space-y-3">
                                            {auditLogs
                                                .filter(log => log.userId === selectedUserForAudit && log.action === 'DECRYPT')
                                                .reduce((acc, log) => {
                                                    // Deduplicate by resourceId/Name
                                                    const secretName = log.details.replace('Accessed secret ', '');
                                                    if (!acc.find(item => item.name === secretName)) acc.push({ name: secretName, id: log.resourceId, date: log.createdAt });
                                                    return acc;
                                                }, [])
                                                .map((item, idx) => (
                                                    <div key={idx} className="flex justify-between items-center p-3 bg-red-50/50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/20">
                                                        <div className="flex items-center">
                                                            <Key className="w-4 h-4 text-red-500 mr-3" />
                                                            <span className="font-bold text-sm">{item.name}</span>
                                                        </div>
                                                        <span className="text-[10px] text-gray-400 uppercase">Last seen: {new Date(item.date).toLocaleDateString()}</span>
                                                    </div>
                                                ))}
                                            {auditLogs.filter(log => log.userId === selectedUserForAudit && log.action === 'DECRYPT').length === 0 && (
                                                <p className="text-gray-400 text-sm italic">No sensitive data access recorded for this user.</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="bg-amber-50 dark:bg-amber-900/10 p-6 rounded-xl border border-amber-100 dark:border-amber-900/20">
                                        <h3 className="font-bold text-amber-600 dark:text-amber-400 text-sm uppercase tracking-wider mb-2 flex items-center"><RefreshCw className="w-4 h-4 mr-2" /> Recommended Actions</h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">If this employee is leaving, we recommend rotating the secrets listed above to ensure no credentials remain known to them.</p>
                                        <ul className="space-y-2 text-xs text-amber-700 dark:text-amber-300 font-medium">
                                            <li className="flex items-center"><div className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-2"></div> Terminate account immediately after rotation</li>
                                            <li className="flex items-center"><div className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-2"></div> Audit external service connections</li>
                                            <li className="flex items-center"><div className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-2"></div> Verify multi-factor authentication status</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'audit' && (role === 'Admin' || role === 'Auditor') && (
                    <div className="space-y-6 animate-fade-in">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-3xl font-black flex items-center"><List className="mr-3 w-8 h-8 text-indigo-500" /> Security Audit Logs</h2>
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                                <input type="text" placeholder="Filter by User..." className="pl-11 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all w-64 shadow-sm" value={auditFilter} onChange={e => setAuditFilter(e.target.value)} />
                            </div>
                        </div>
                        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-xl">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 dark:bg-gray-900/50 text-xs font-bold uppercase tracking-widest text-gray-500">
                                    <tr><th className="px-6 py-4">Timestamp</th><th className="px-6 py-4">Operator</th><th className="px-6 py-4">Operation</th><th className="px-6 py-4">Details</th><th className="px-6 py-4">IP Signature</th></tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {auditLogs.filter(log => (users.find(u => u.id === log.userId)?.username || String(log.userId)).toLowerCase().includes(auditFilter.toLowerCase())).map(log => (
                                        <tr key={log.id} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors">
                                            <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                                            <td className="px-6 py-4 font-bold">{users.find(u => u.id === log.userId)?.username || log.userId}</td>
                                            <td className="px-6 py-4"><span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded font-mono text-xs uppercase">{log.action}</span></td>
                                            <td className="px-6 py-4 text-gray-600 dark:text-gray-400">{log.details}</td>
                                            <td className="px-6 py-4 font-mono text-xs text-gray-400">{log.ipAddress}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'developer' && (role === 'Developer' || role === 'DevOps' || role === 'Automation') && (
                    <div className="space-y-8 animate-fade-in">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                            <h2 className="text-3xl font-black flex items-center"><Terminal className="mr-3 w-8 h-8 text-emerald-500" /> Developer Console</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm transition-all hover:shadow-xl group">
                                <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl w-fit mb-6 group-hover:scale-110 transition-transform"><Code className="w-6 h-6 text-emerald-600 dark:text-emerald-400" /></div>
                                <h3 className="text-xl font-bold mb-4">API Documentation</h3>
                                <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
                                    <p>Connect your services securely using our encrypted endpoints.</p>
                                    <ul className="space-y-2 font-mono bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                                        <li className="flex items-center"><span className="text-emerald-500 font-bold mr-2">GET</span> /api/secrets</li>
                                        <li className="flex items-center"><span className="text-blue-500 font-bold mr-2">POST</span> /api/secrets/decrypt/:id</li>
                                        <li className="flex items-center"><span className="text-amber-500 font-bold mr-2">PUT</span> /api/secrets/rotate/:id</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm transition-all hover:shadow-xl group">
                                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-2xl w-fit mb-6 group-hover:scale-110 transition-transform"><Cpu className="w-6 h-6 text-blue-600 dark:text-blue-400" /></div>
                                <h3 className="text-xl font-bold mb-4">System Console</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl">
                                        <span className="text-sm font-medium text-gray-500">Node Version</span>
                                        <span className="font-mono text-sm">v18.16.0</span>
                                    </div>
                                    <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl">
                                        <span className="text-sm font-medium text-gray-500">Memory Load</span>
                                        <span className="text-emerald-500 font-bold text-sm">Optimal</span>
                                    </div>
                                    <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl">
                                        <span className="text-sm font-medium text-gray-500">Database Driver</span>
                                        <span className="font-mono text-sm">Sequelize/SQLite</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* [NEW] Secure Backend Proxy Tester */}
                        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md rounded-3xl border border-blue-200 dark:border-blue-900/30 p-8 animate-fade-in shadow-xl">
                            <div className="flex items-center mb-6">
                                <div className="p-3 bg-blue-100 dark:bg-blue-900/40 rounded-2xl mr-4">
                                    <ShieldCheck className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black">Secure Backend Proxy</h3>
                                    <p className="text-sm text-gray-500">Test API calls without exposing raw secret keys to the browser.</p>
                                </div>
                                <div className="flex flex-wrap gap-2 ml-auto">
                                    <button
                                        type="button"
                                        onClick={() => setProxyData({
                                            ...proxyData,
                                            method: 'GET',
                                            targetUrl: 'https://generativelanguage.googleapis.com/v1beta/models?key={{SECRET_VALUE}}',
                                            headers: '{}',
                                            body: '{}'
                                        })}
                                        className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800 hover:scale-105 transition-transform"
                                    >
                                        🔍 Check Available Models
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setProxyData({
                                            ...proxyData,
                                            method: 'POST',
                                            targetUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={{SECRET_VALUE}}',
                                            headers: '{\n  "Content-Type": "application/json"\n}',
                                            body: '{\n  "contents": [{\n    "parts": [{\n      "text": "Write a short poem about a secure vault."\n    }]\n  }]\n}'
                                        })}
                                        className="text-[10px] font-bold bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 hover:scale-105 transition-transform"
                                    >
                                        🚀 Load Gemini 2.5 Flash
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setProxyData({
                                            ...proxyData,
                                            method: 'POST',
                                            targetUrl: 'https://httpbin.org/post',
                                            headers: '{\n  "X-SSH-Key": "{{SECRET_VALUE}}",\n  "Content-Type": "application/json"\n}',
                                            body: '{\n  "action": "remote-exec",\n  "command": "uptime"\n}'
                                        })}
                                        className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 hover:scale-105 transition-transform"
                                    >
                                        🔑 SSH Proxy Preset
                                    </button>
                                </div>
                            </div>

                            <form onSubmit={handleProxyExecute} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Target Secret</label>
                                            <select className="w-full bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500" value={proxyData.secretId} onChange={e => setProxyData({ ...proxyData, secretId: e.target.value })} required>
                                                <option value="">Select a Secret...</option>
                                                {secrets.map(s => <option key={s.id} value={s.id}>{s.name} ({s.type})</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">HTTP Method</label>
                                            <select className="w-full bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500" value={proxyData.method} onChange={e => setProxyData({ ...proxyData, method: e.target.value })}>
                                                <option value="GET">GET</option>
                                                <option value="POST">POST</option>
                                                <option value="PUT">PUT</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Target URL</label>
                                        <input type="url" placeholder="https://api.example.com/data" className="w-full bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500" value={proxyData.targetUrl} onChange={e => setProxyData({ ...proxyData, targetUrl: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Headers (JSON) - Use {"{{SECRET_VALUE}}"} placeholder</label>
                                        <textarea className="w-full bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm" rows="3" value={proxyData.headers} onChange={e => setProxyData({ ...proxyData, headers: e.target.value })}></textarea>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Request Body (JSON) - Use {"{{SECRET_VALUE}}"} placeholder</label>
                                        <textarea className="w-full bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm" rows="4" value={proxyData.body} onChange={e => setProxyData({ ...proxyData, body: e.target.value })}></textarea>
                                    </div>
                                    <button type="submit" disabled={isProxyLoading} className={`w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center space-x-2 ${isProxyLoading ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}>
                                        {isProxyLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Terminal className="w-5 h-5" />}
                                        <span>{isProxyLoading ? 'Executing Request...' : 'Trigger Secure Call'}</span>
                                    </button>
                                </div>
                                <div className="bg-gray-900 rounded-3xl p-6 overflow-hidden flex flex-col border border-gray-800 min-h-[400px]">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex space-x-1.5">
                                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                                            <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                        </div>
                                        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Proxy Response Output</span>
                                    </div>
                                    <div className="flex-1 overflow-auto font-mono text-xs text-blue-400 custom-scrollbar">
                                        {proxyResponse ? (
                                            <pre className="whitespace-pre-wrap">{JSON.stringify(proxyResponse, null, 2)}</pre>
                                        ) : (
                                            <div className="h-full flex items-center justify-center text-gray-700 italic">
                                                Waiting for secure execution...
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>

            {/* [NEW] Custom Confirmation Modal */}
            {confirmModal.show && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 max-w-md w-full border border-gray-200 dark:border-gray-800 shadow-2xl scale-in">
                        <div className="flex items-center mb-6">
                            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-2xl mr-4">
                                <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
                            </div>
                            <h3 className="text-2xl font-black">{confirmModal.title}</h3>
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
                            {confirmModal.message}
                        </p>
                        <div className="flex space-x-4">
                            <button
                                onClick={() => setConfirmModal({ ...confirmModal, show: false })}
                                className="flex-1 py-4 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-2xl font-bold transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    confirmModal.onConfirm();
                                    setConfirmModal({ ...confirmModal, show: false });
                                }}
                                className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold shadow-lg shadow-red-500/20 active:scale-95 transition-all"
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Components... */}

            {/* Modals */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg border border-gray-200 dark:border-gray-700 p-8 shadow-2xl animate-scale-in">
                        <h3 className="text-2xl font-black mb-8">Store New Secret</h3>
                        <form onSubmit={handleCreate} className="space-y-6">
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Name</label><input type="text" className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={newSecret.name} onChange={e => setNewSecret({ ...newSecret, name: e.target.value })} required /></div>
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Type</label><select className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={newSecret.type} onChange={e => setNewSecret({ ...newSecret, type: e.target.value })}><option value="API_KEY">API Key</option><option value="SSH_KEY">SSH Key</option></select></div>
                            <div>
                                <label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Secret / SSH Key Content</label>
                                {newSecret.type === 'SSH_KEY' ? (
                                    <textarea
                                        className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-xs"
                                        rows="6"
                                        value={newSecret.value}
                                        onChange={e => setNewSecret({ ...newSecret, value: e.target.value })}
                                        placeholder="Paste your private key or sensitive content here..."
                                        required
                                    />
                                ) : (
                                    <input
                                        type="password"
                                        title="This field is protected"
                                        className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={newSecret.value}
                                        onChange={e => setNewSecret({ ...newSecret, value: e.target.value })}
                                        required
                                    />
                                )}
                            </div>
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Description</label><textarea className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={newSecret.description} onChange={e => setNewSecret({ ...newSecret, description: e.target.value })} rows="3"></textarea></div>
                            <div className="flex gap-3 pt-4"><button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-gray-500 font-bold hover:text-gray-800 dark:hover:text-white transition-colors">Cancel</button><button type="submit" className="flex-2 px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95 transition-all">Encrypt & Store</button></div>
                        </form>
                    </div>
                </div>
            )}

            {showRotateModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg border border-gray-200 dark:border-gray-700 p-8 shadow-2xl animate-scale-in">
                        <h3 className="text-2xl font-black mb-4 text-amber-600 dark:text-amber-500 flex items-center"><RefreshCw className="mr-3 w-6 h-6" /> Rotate Secret</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-8 font-medium">Overwriting with new encrypted value. This action is audited and irreversible.</p>
                        <form onSubmit={handleRotate} className="space-y-6">
                            <div>
                                <label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">New Secret / Key Value</label>
                                {secrets.find(s => s.id === rotateSecretId)?.type === 'SSH_KEY' ? (
                                    <textarea
                                        className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-amber-500 outline-none font-mono text-xs"
                                        rows="6"
                                        value={rotateValue}
                                        onChange={e => setRotateValue(e.target.value)}
                                        required
                                    />
                                ) : (
                                    <input
                                        type="password"
                                        title="This field is protected"
                                        className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-amber-500 outline-none font-mono"
                                        value={rotateValue}
                                        onChange={e => setRotateValue(e.target.value)}
                                        required
                                    />
                                )}
                            </div>
                            <div className="flex gap-3 pt-4"><button type="button" onClick={() => setShowRotateModal(false)} className="flex-1 py-3 text-gray-500 font-bold hover:text-gray-800 transition-colors">Abort</button><button type="submit" className="flex-2 px-8 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 shadow-lg shadow-amber-500/20 active:scale-95 transition-all">Rotate Key</button></div>
                        </form>
                    </div>
                </div>
            )}

            {showEditSecretModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg border border-gray-200 dark:border-gray-700 p-8 shadow-2xl animate-scale-in">
                        <h3 className="text-2xl font-black mb-8 flex items-center"><Edit className="mr-3 text-blue-500" /> Edit Metadata</h3>
                        <form onSubmit={handleEditSecret} className="space-y-6">
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Name</label><input type="text" className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={editSecretData.name} onChange={e => setEditSecretData({ ...editSecretData, name: e.target.value })} required /></div>
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Type</label><select className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={editSecretData.type} onChange={e => setEditSecretData({ ...editSecretData, type: e.target.value })}><option value="API_KEY">API Key</option><option value="SSH_KEY">SSH Key</option></select></div>
                            <div><label className="text-sm font-bold text-gray-500 dark:text-gray-400 ml-1">Description</label><textarea className="w-full bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" value={editSecretData.description} onChange={e => setEditSecretData({ ...editSecretData, description: e.target.value })} rows="3"></textarea></div>
                            <div className="flex gap-3 pt-4"><button type="button" onClick={() => setShowEditSecretModal(false)} className="flex-1 py-3 text-gray-500 font-bold">Cancel</button><button type="submit" className="flex-2 px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all">Save Changes</button></div>
                        </form>
                    </div>
                </div>
            )}

            {decryptedValue && (
                <div className="fixed bottom-6 right-6 bg-white dark:bg-gray-800 border-2 border-green-500 p-6 rounded-2xl shadow-2xl animate-fade-in-up md:w-96 z-50">
                    <div className="flex justify-between items-center mb-4"><h3 className="text-green-600 dark:text-green-400 font-bold flex items-center"><Unlock className="w-4 h-4 mr-2" /> Decrypted Data</h3><button onClick={() => setDecryptedValue(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white">&times;</button></div>
                    <div className="bg-gray-50 dark:bg-black/40 p-4 rounded-xl font-mono text-lg select-all border border-green-200 dark:border-green-900/50 break-all">{decryptedValue}</div>
                    <p className="text-[10px] text-gray-400 mt-3 uppercase tracking-tighter">Auto-clearing in 10 seconds for security.</p>
                </div>
            )}

            {notification && (
                <div className={`fixed top-6 right-6 p-4 rounded-2xl shadow-2xl z-50 animate-fade-in-down max-w-sm flex items-start space-x-3 border ${notification.type === 'success' ? 'bg-green-100 border-green-500 text-green-900 dark:bg-green-900/90 dark:border-green-500/50 dark:text-green-100' : 'bg-red-100 border-red-500 text-red-900 dark:bg-red-900/90 dark:border-red-500/50 dark:text-red-100'}`}>
                    <div className="flex-1 text-sm font-bold">{notification.message}</div>
                    <button onClick={() => setNotification(null)} className="opacity-70 hover:opacity-100 transition-opacity">&times;</button>
                </div>
            )}
        </div>
    );
}
