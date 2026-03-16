import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../services/api';

export const useInactivityTimeout = () => {
    const navigate = useNavigate();

    const handleLogout = useCallback(async () => {
        // Only run if user is considered logged in
        if (localStorage.getItem('isLoggedIn') === 'true') {
            try { await logout(); } catch (err) { }
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('role');
            navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        let timer;
        const resetTimer = () => {
            clearTimeout(timer);
            // 15 minutes
            timer = setTimeout(handleLogout, 900000);
        };

        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        events.forEach(event => document.addEventListener(event, resetTimer));

        resetTimer();

        return () => {
            clearTimeout(timer);
            events.forEach(event => document.removeEventListener(event, resetTimer));
        };
    }, [handleLogout]);
};
