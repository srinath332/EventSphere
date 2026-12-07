/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            keyframes: {
                slideDown: {
                    from: { opacity: '0', transform: 'translateY(-0.5rem)' },
                    to: { opacity: '1', transform: 'translateY(0)' },
                },
            },
            animation: {
                'slide-down': 'slideDown 180ms ease-out',
            },
        },
    },
    plugins: [],
}