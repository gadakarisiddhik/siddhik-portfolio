document.addEventListener('DOMContentLoaded', () => {
    // Array of vibrant color hex codes for dynamic theme change
    const colors = [
        '#FF6B6B', // Red
        '#4ECDC4', // Teal
        '#45B7D1', // Cyan
        '#F3C623', // Gold
        '#A167A5', // Lavender
        '#6D7AD3'  // Periwinkle
    ];
    let colorIndex = 0;
    const root = document.documentElement;

    /**
     * Changes the primary and secondary CSS variables to a new color from the array.
     */
    function changeThemeColor() {
        // Get the new primary color
        const newPrimaryColor = colors[colorIndex];
        
        // Use the next color in the array as a secondary color for contrast/variety
        const nextIndex = (colorIndex + 1) % colors.length;
        const newSecondaryColor = colors[nextIndex];

        // Apply the new colors to the CSS variables
        root.style.setProperty('--primary-color', newPrimaryColor);
        root.style.setProperty('--secondary-color', newSecondaryColor);

        // Move to the next color in the array
        colorIndex = (colorIndex + 1) % colors.length;
    }

    // Initialize with the first dynamic color
    changeThemeColor();

    // Change the color every 7 seconds (7000 milliseconds) for a subtle, colorful effect
    setInterval(changeThemeColor, 7000);

    // --- Optional: Header Scroll Effect ---
    const header = document.querySelector('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
            header.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.1)';
        } else {
            header.style.backgroundColor = 'var(--background-dark)';
            header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
        }
    });
});