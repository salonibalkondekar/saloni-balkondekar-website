// Draw the footer signature once, when it first scrolls into view.
const signature = document.querySelector('.signature');
if (signature && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js');
    new IntersectionObserver((entries, observer) => {
        if (!entries[0].isIntersecting) return;
        signature.classList.add('drawn');
        observer.disconnect();
    }, { threshold: 0.6 }).observe(signature);
}
