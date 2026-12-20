export const clamp = n => Math.max(0, Math.min(1, n));

// The title stays as selectable type. Set offsets on individual letters so
// the pointer response and the scroll exit can work independently.
export function prepareTitle(heading) {
    const letters = [...heading.children];
    let centres = [];
    let radius = 1;

    function measure() {
        const rect = heading.getBoundingClientRect();
        centres = letters.map(letter => rect.left + letter.offsetLeft + letter.offsetWidth / 2);
        radius = Math.max(1, rect.width * .24);
    }
    function point(x) {
        letters.forEach((letter, index) => {
            const proximity = x === null ? 0 : clamp(1 - Math.abs(x - centres[index]) / radius);
            letter.style.setProperty('--lift', proximity * proximity);
        });
    }
    function reveal(position) {
        letters.forEach((letter, index) => {
            const offset = index / letters.length;
            const exit = clamp((position - offset * .24) / .52);
            letter.style.opacity = 1 - exit;
            letter.style.transform = `translateY(${-exit * 56}%)`;
        });
    }
    return { measure, point, reveal };
}

// Use the same scroll distance for the keyboard, the next/previous
// controls and native wheel and touch input.
export function moveToFrame(section, index, count) {
    if (!count) return;
    const travel = section.offsetHeight - section.firstElementChild.offsetHeight;
    if (travel <= 0) return;
    const start = section.getBoundingClientRect().top + window.scrollY;
    const step = Math.max(0, Math.min(count + 1, index));
    window.scrollTo({ top: start + travel * step / (count + 1), behavior: 'smooth' });
}

export function formatTitle(text) {
    if (!text || text !== text.toUpperCase()) return text;
    return text.replace(/[A-Z]+/g, word =>
        /^(NSS|MJCET|MUN|YDS|AI|NCC|NSSDC|IT|NGO|HIV|AIDS|BLS|CPR|HSC|HSS|SWACHHATA)$/.test(word)
            ? word : word[0] + word.slice(1).toLowerCase());
}
