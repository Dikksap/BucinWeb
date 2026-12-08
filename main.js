// URL Web App Google Apps Script yang sudah di-deploy
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyQFpd6T-8wpQjbyGZD1d90SZnT2uj88AoLhI3kYWeAy03pULaS6jjboCJJThCusIYVpg/exec';

const MAX_NAME_LENGTH = 50;
const MAX_MESSAGE_LENGTH = 500;

const entriesContainer = document.getElementById('guestbook-entries');
const form = document.getElementById('guestbook-form');
const nameInput = document.getElementById('guest-name');
const messageInput = document.getElementById('guest-message');
const submitButton = form.querySelector('button[type="submit"]');

// Hapus semua isi dinamis (entri, pesan kosong, pesan error), sisakan judul
function clearEntries() {
    entriesContainer
        .querySelectorAll('.guestbook-entry, .no-entries, .error-message')
        .forEach(el => el.remove());
}

// Buat elemen dengan teks biasa (textContent), bukan HTML, untuk mencegah XSS
function createTextElement(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
}

function parseTimestamp(value) {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
}

function formatDate(time) {
    if (!time) return '';
    return new Date(time).toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function renderEntry(comment) {
    const entry = document.createElement('div');
    entry.className = 'guestbook-entry';
    entry.append(
        createTextElement('h4', `${String(comment.Name ?? 'Anonim')} bilang:`),
        createTextElement('p', `"${String(comment.Message ?? '')}"`),
        createTextElement('small', formatDate(comment.time))
    );
    return entry;
}

// Muat pesan dari Google Sheet
async function loadComments() {
    try {
        const response = await fetch(WEB_APP_URL);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const comments = Array.isArray(data) ? data : [];

        clearEntries();

        if (comments.length === 0) {
            entriesContainer.append(createTextElement('p',
                'Belum ada pesan. Jadi yang pertama meninggalkan jejak!', 'no-entries'));
            return;
        }

        comments
            .map(c => ({ ...c, time: parseTimestamp(c.Timestamp) }))
            .sort((a, b) => b.time - a.time) // terbaru di atas
            .forEach(c => entriesContainer.append(renderEntry(c)));
    } catch (error) {
        console.error('Error loading comments:', error);
        clearEntries();
        entriesContainer.append(createTextElement('p',
            'Gagal memuat pesan. Silakan coba lagi nanti.', 'error-message'));
    }
}

// Kirim pesan buku tamu
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const message = messageInput.value.trim();

    if (!name || !message) {
        showAlert('Nama dan pesan tidak boleh kosong!', 'error');
        return;
    }
    if (name.length > MAX_NAME_LENGTH || message.length > MAX_MESSAGE_LENGTH) {
        showAlert(`Nama maks. ${MAX_NAME_LENGTH} karakter, pesan maks. ${MAX_MESSAGE_LENGTH} karakter.`, 'error');
        return;
    }

    // Cegah pengiriman ganda
    submitButton.disabled = true;
    try {
        const response = await fetch(WEB_APP_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ name, message })
        });
        const result = await response.json();

        if (result.status === 'success') {
            showAlert('Pesan berhasil terkirim! 💖', 'success');
            form.reset();
            loadComments();
        } else {
            showAlert('Gagal mengirim pesan. Silakan coba lagi.', 'error');
        }
    } catch (error) {
        console.error('Error submitting comment:', error);
        showAlert('Terjadi kesalahan saat mengirim pesan.', 'error');
    } finally {
        submitButton.disabled = false;
    }
});

// Tampilkan notifikasi singkat
function showAlert(message, type) {
    const alertEl = createTextElement('div', message, `alert ${type}`);
    document.body.appendChild(alertEl);
    setTimeout(() => alertEl.classList.add('show'), 10);
    setTimeout(() => {
        alertEl.classList.remove('show');
        setTimeout(() => alertEl.remove(), 500);
    }, 3000);
}

// Animasi hati berjatuhan
const canvas = document.getElementById('falling-hearts-canvas');
const ctx = canvas.getContext('2d');
const heartColors = ['#ff69b4', '#ff1493', '#ff8adc', '#ffb6c1'];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

class Heart {
    constructor() {
        this.reset();
        this.y = Math.random() * -100;
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * -100 - 50;
        this.size = Math.random() * 20 + 10;
        this.speed = Math.random() * 2 + 1;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = Math.random() * 0.05 - 0.025;
        this.color = heartColors[Math.floor(Math.random() * heartColors.length)];
        this.opacity = Math.random() * 0.5 + 0.5;
        this.wobbleSpeed = Math.random() * 0.02 + 0.01;
        this.wobbleOffset = Math.random() * Math.PI * 2;
    }

    update() {
        this.y += this.speed;
        this.rotation += this.rotationSpeed;
        this.wobbleOffset += this.wobbleSpeed;
        if (this.y > canvas.height + this.size) this.reset();
    }

    draw() {
        const s = this.size / 2;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.scale(1, 1 + Math.sin(this.wobbleOffset) * 0.1);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s, -s, s, s, 0, s);
        ctx.bezierCurveTo(-s, s, -s, -s, 0, -s);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.opacity;
        ctx.fill();
        ctx.restore();
    }
}

resizeCanvas();
const hearts = Array.from({ length: 30 }, () => new Heart());

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const heart of hearts) {
        heart.update();
        heart.draw();
    }
    requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
    resizeCanvas();
    // Sebar ulang posisi horizontal agar hati mengisi lebar layar yang baru
    hearts.forEach(h => { if (h.x > canvas.width) h.x = Math.random() * canvas.width; });
});

// Inisialisasi (module script sudah berjalan setelah DOM siap)
loadComments();
animate();

document.addEventListener('click', () => {
    const audio = document.getElementById('bucinMusic');
    if (audio.paused) {
        audio.play().catch(err => console.log('Autoplay prevented:', err));
    }
}, { once: true });
