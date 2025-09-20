// --- 1. DOM Element Selection ---

const mobileMenuBtn = document.getElementById('mobile-menu-btn') as HTMLButtonElement | null;
const mobileMenu = document.getElementById('mobile-menu') as HTMLDivElement | null;
const mobileMenuIcon = document.getElementById('mobile-menu-icon') as HTMLElement | null;
const yearSpan = document.getElementById("current-year") as HTMLSpanElement | null;

// --- 2. Main Menu Toggle Logic ---

if (mobileMenuBtn && mobileMenu && mobileMenuIcon) {
    mobileMenuBtn.addEventListener('click', () => {
        // Toggle the 'active' class on the menu to show/hide it.
        mobileMenu.classList.toggle('active');

        // Check if the menu is now active to decide which icon to show.
        if (mobileMenu.classList.contains('active')) {
            // If active, show the close icon ('fa-times').
            mobileMenuIcon.classList.remove('fa-bars');
            mobileMenuIcon.classList.add('fa-times');
        } else {
            // If not active, show the hamburger icon ('fa-bars').
            mobileMenuIcon.classList.remove('fa-times');
            mobileMenuIcon.classList.add('fa-bars');
        }
    });
}

// --- 3. Close Menu on Link Click ---

const mobileMenuLinks = document.querySelectorAll('#mobile-menu a');


mobileMenuLinks.forEach(link => {
    link.addEventListener('click', () => {
        if (mobileMenu && mobileMenuIcon) {
            mobileMenu.classList.remove('active');
            mobileMenuIcon.classList.remove('fa-times');
            mobileMenuIcon.classList.add('fa-bars');
        }
    });
});

// --- 4. Set Current Year in Footer ---
if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear().toString();
}