import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Shield, Layout, ArrowRight, Github, Twitter, Activity, Key, Database } from 'lucide-react';

export default function Home() {
    const navigate = useNavigate();
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

    return (
        <div className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30 overflow-x-hidden">
            {/* Navbar */}
            <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/40 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center space-x-3 group cursor-pointer" onClick={() => navigate('/')}>
                        <div className="p-2 bg-blue-600 rounded-lg group-hover:scale-110 transition-all duration-300 shadow-[0_0_20px_rgba(37,99,235,0.4)]">
                            <ShieldCheck className="text-white w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-black tracking-tighter bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
                            VAULT
                        </h1>
                    </div>
                    <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-400">
                        <a href="#features" className="hover:text-white transition-colors">Features</a>
                        <a href="#security" className="hover:text-white transition-colors">Security</a>
                        <button
                            onClick={() => navigate(isLoggedIn ? '/dashboard' : '/login')}
                            className="px-6 py-2.5 bg-white text-black rounded-full font-bold hover:scale-105 transition-all active:scale-95"
                        >
                            {isLoggedIn ? 'Go to Dashboard' : 'Login'}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative pt-32 pb-20 px-6">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-blue-600/10 blur-[120px] rounded-full -z-10"></div>

                <div className="max-w-7xl mx-auto text-center">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-blue-400 text-xs font-bold mb-8 animate-fade-in">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        <span className="uppercase tracking-widest">v2.5 Now Available</span>
                    </div>

                    <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.9] animate-fade-in-up">
                        SECURE YOUR <br />
                        <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-emerald-400 bg-clip-text text-transparent">DIGITAL FUTURE</span>
                    </h1>

                    <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-400 mb-12 leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        The ultimate platform for modern, encrypted credential management.
                        Protect, organize, and access your sensitive data with unmatched security and control.
                    </p>

                    <div className="flex flex-col md:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <button
                            onClick={() => navigate(isLoggedIn ? '/dashboard' : '/login')}
                            className="w-full md:w-auto px-10 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg shadow-[0_20px_40px_-10px_rgba(37,99,235,0.3)] hover:scale-105 active:scale-95 transition-all group"
                        >
                            Get Started for Free
                            <ArrowRight className="inline-block ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>
                        <button className="w-full md:w-auto px-10 py-5 bg-white/5 border border-white/10 text-white rounded-2xl font-bold text-lg hover:bg-white/10 transition-all">
                            View Documentation
                        </button>
                    </div>
                </div>
            </section>

            {/* Feature Cards */}
            <section id="features" className="py-20 px-6">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="group p-8 rounded-[2.5rem] bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-500 hover:translate-y-[-8px]">
                        <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                            <Lock className="w-8 h-8 text-blue-500" />
                        </div>
                        <h3 className="text-2xl font-black mb-4">Encrypted Storage</h3>
                        <p className="text-gray-400 leading-relaxed">
                            Zero-knowledge encryption ensures your credentials, passwords, and sensitive files are fully protected and accessible only by you.
                        </p>
                    </div>

                    <div className="group p-8 rounded-[2.5rem] bg-white/5 border border-white/10 hover:border-emerald-500/50 transition-all duration-500 hover:translate-y-[-8px]">
                        <div className="w-16 h-16 bg-emerald-600/20 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                            <Shield className="w-8 h-8 text-emerald-500" />
                        </div>
                        <h3 className="text-2xl font-black mb-4">Secure Proxy</h3>
                        <p className="text-gray-400 leading-relaxed">
                            Route data through a secure, anonymous network for seamless access without compromising identity or security.
                        </p>
                    </div>

                    <div className="group p-8 rounded-[2.5rem] bg-white/5 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:translate-y-[-8px]">
                        <div className="w-16 h-16 bg-purple-600/20 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                            <Layout className="w-8 h-8 text-purple-500" />
                        </div>
                        <h3 className="text-2xl font-black mb-4">Full Auditability</h3>
                        <p className="text-gray-400 leading-relaxed">
                            Comprehensive activity tracking and detailed logs provide complete oversight of all access, changes, and actions within your vault.
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-20 px-6 border-t border-white/5 bg-black/40">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="text-gray-500 text-sm font-bold tracking-widest uppercase">
                        VAULT 2024
                    </div>
                    <div className="flex space-x-8 text-gray-400 text-sm font-medium">
                        <a href="#" className="hover:text-white transition-colors">Privacy</a>
                        <a href="#" className="hover:text-white transition-colors">Security</a>
                        <a href="#" className="hover:text-white transition-colors">Terms</a>
                        <a href="#" className="hover:text-white transition-colors">Contact</a>
                    </div>
                    <div className="flex space-x-6 text-gray-400">
                        <Github className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
                        <Twitter className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
                    </div>
                </div>
            </footer>

            <style jsx>{`
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 1s ease-out forwards;
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
                }
            `}</style>
        </div>
    );
}
