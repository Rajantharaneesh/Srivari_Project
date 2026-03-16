import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, forgotPassword, changePassword } from '../services/api';
import { Lock, Shield, User, Key, ArrowLeft, Sun, Moon } from 'lucide-react';

export default function Login() {
    const [mode, setMode] = useState('login'); // 'login', 'forgot-password', 'change-password'
    const [formData, setFormData] = useState({ username: '', password: '', newPassword: '', confirmPassword: '' });
    const [tempToken, setTempToken] = useState(null);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const navigate = useNavigate();

    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

    useEffect(() => {
        const root = window.document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        try {
            if (mode === 'login') {
                const response = await login(formData.username, formData.password);

                if (response.requiresPasswordChange) {
                    setTempToken(response.tempToken);
                    setMode('change-password');
                    setSuccessMessage('Security requirement: You must set a new complex password to continue.');
                    setFormData({ ...formData, password: '', newPassword: '', confirmPassword: '' });
                } else {
                    localStorage.setItem('isLoggedIn', 'true');
                    localStorage.setItem('role', response.role);
                    navigate('/dashboard', { state: { showLoginToast: true } });
                }

            } else if (mode === 'forgot-password') {
                const res = await forgotPassword(formData.username);
                setSuccessMessage(res.message);
                setMode('login');
                setFormData({ ...formData, password: '' });

            } else if (mode === 'change-password') {
                if (formData.newPassword !== formData.confirmPassword) {
                    setError('Passwords do not match');
                    return;
                }
                const res = await changePassword(tempToken, formData.newPassword);
                localStorage.setItem('isLoggedIn', 'true');
                localStorage.setItem('role', res.role);
                navigate('/dashboard', { state: { showLoginToast: true } });
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-900 px-4 font-sans transition-colors duration-200">
            <div className="absolute top-6 right-6">
                <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="p-3 bg-white dark:bg-gray-800 shadow-md rounded-full text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-all hover:scale-105"
                >
                    {theme === 'dark' ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
                </button>
            </div>

            <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-200 dark:border-gray-700">
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-4">
                        <div className="p-3 bg-blue-600 rounded-full shadow-lg shadow-blue-600/20">
                            {mode === 'change-password' ? <Key className="w-8 h-8 text-white" /> : <Shield className="w-8 h-8 text-white" />}
                        </div>
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">DB2 Secure Vault</h2>
                    <p className="text-gray-400">
                        {mode === 'login' && 'Restricted Credential Access'}
                        {mode === 'forgot-password' && 'Request Password Reset'}
                        {mode === 'change-password' && 'Update Your Password'}
                    </p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-lg mb-6 text-sm text-center flex items-center justify-center">
                        {error.includes('locked') ? <Lock className="w-4 h-4 mr-2" /> : null}
                        {error}
                    </div>
                )}

                {successMessage && (
                    <div className="bg-green-500/10 border border-green-500/50 text-green-400 p-3 rounded-lg mb-6 text-sm text-center">
                        {successMessage}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6" autoComplete="off">
                    {(mode === 'login' || mode === 'forgot-password') && (
                        <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">Authorized ID</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                                <input
                                    type="text"
                                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                    placeholder="Enter username"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                    required
                                    disabled={mode === 'change-password'}
                                    autoComplete="off"
                                />
                            </div>
                        </div>
                    )}

                    {mode === 'login' && (
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-gray-400 text-sm font-medium">Password</label>
                                <button
                                    type="button"
                                    onClick={() => { setMode('forgot-password'); setError(''); setSuccessMessage(''); }}
                                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                                <input
                                    type="password"
                                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    required
                                    autoComplete="new-password"
                                />
                            </div>
                        </div>
                    )}

                    {mode === 'change-password' && (
                        <>
                            <div>
                                <label className="block text-gray-400 text-sm font-medium mb-2">New Complex Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                                    <input
                                        type="password"
                                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        placeholder="••••••••"
                                        value={formData.newPassword}
                                        onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                                        required
                                        autoComplete="new-password"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-2">Must be 8+ chars and contain upper, lower, number, and special character.</p>
                            </div>
                            <div>
                                <label className="block text-gray-400 text-sm font-medium mb-2">Confirm Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                                    <input
                                        type="password"
                                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        placeholder="••••••••"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                        required
                                        autoComplete="new-password"
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-lg shadow-blue-600/20 mt-4"
                    >
                        {mode === 'login' && 'Authenticate System'}
                        {mode === 'forgot-password' && 'Submit Request'}
                        {mode === 'change-password' && 'Update Password & Login'}
                    </button>
                </form>

                {mode === 'forgot-password' && (
                    <div className="mt-6 text-center">
                        <button
                            onClick={() => { setMode('login'); setError(''); setSuccessMessage(''); }}
                            className="flex items-center justify-center w-full text-gray-400 hover:text-white text-sm transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            Back to Secure Login
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
