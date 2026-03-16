import { useEffect } from 'react';

export const useClipboardProtection = (onBlocked) => {
    useEffect(() => {
        const handleContext = (e) => e.preventDefault();
        const handleCopy = (e) => {
            e.preventDefault();
            if (onBlocked) onBlocked();
        };
        const handlePaste = (e) => e.preventDefault();
        const handleCut = (e) => e.preventDefault();

        document.addEventListener('contextmenu', handleContext);
        document.addEventListener('copy', handleCopy);
        document.addEventListener('paste', handlePaste);
        document.addEventListener('cut', handleCut);

        // Disable certain key combos (Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Shift+I for dev tools if desperate)
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a'].includes(e.key.toLowerCase())) {
                e.preventDefault();
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('contextmenu', handleContext);
            document.removeEventListener('copy', handleCopy);
            document.removeEventListener('paste', handlePaste);
            document.removeEventListener('cut', handleCut);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);
};
