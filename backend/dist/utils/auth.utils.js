// Generates a clean 8-character password key like "K9P2-M4X7"
export const generateReadableKey = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes confusing 0, O, 1, I
    let key = '';
    for (let i = 0; i < 8; i++) {
        if (i === 4)
            key += '-';
        key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
};
