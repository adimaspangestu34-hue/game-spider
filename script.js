const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Elemen UI
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');

// Ukuran Kanvas Responsif
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Variabel Game
let gameRunning = true;
let cameraX = 0;
let startX = 150;
let score = 0;
let highScore = localStorage.getItem('spidermanHighScore') || 0;
highScoreEl.textContent = highScore;

// Konstanta Fisika
const GRAVITY = 0.55;
const FRICTION = 0.88;
const AIR_RESISTANCE = 0.992;

// Status Input
const keys = {
    left: false,
    right: false,
    jump: false,
    web: false
};

// Objek Karakter Spiderman
const player = {
    x: startX,
    y: 200,
    width: 28,
    height: 44,
    vx: 0,
    vy: 0,
    speed: 0.9,
    maxSpeed: 8,
    jumpPower: -13.5,
    grounded: false,
    facing: 1, // 1 = kanan, -1 = kiri
    runCycle: 0,
    web: {
        active: false,
        anchorX: 0,
        anchorY: 0,
        length: 0
    }
};

// Daftar Gedung (Platform & Tempat Menempelkan Jaring)
let buildings = [];
let bgBuildings = [];

// Inisialisasi Dunia / Gedung
function initWorld() {
    buildings = [];
    bgBuildings = [];

    // Gedung awal tempat Spiderman berdiri
    buildings.push({
        x: 0,
        y: canvas.height - 160,
        width: 450,
        height: 400,
        color: '#1b2436',
        windows: generateWindows(450, 400)
    });

    // Generate gedung-gedung berikutnya
    generateBuildingsUntil(3000);
    generateBgBuildingsUntil(3000);
}

function generateWindows(w, h) {
    const winList = [];
    const cols = Math.floor((w - 20) / 28);
    const rows = Math.floor((h - 20) / 38);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (Math.random() > 0.35) {
                winList.push({
                    x: 15 + c * 28,
                    y: 20 + r * 38,
                    lit: Math.random() > 0.4
                });
            }
        }
    }
    return winList;
}

function generateBuildingsUntil(targetX) {
    let lastBuilding = buildings[buildings.length - 1];
    while (lastBuilding.x + lastBuilding.width < targetX) {
        const gap = 140 + Math.random() * 240; // Jarak antar gedung
        const width = 160 + Math.random() * 220;
        const height = 140 + Math.random() * (canvas.height * 0.45);
        const newBuilding = {
            x: lastBuilding.x + lastBuilding.width + gap,
            y: canvas.height - height,
            width: width,
            height: height + 200,
            color: Math.random() > 0.5 ? '#1b2436' : '#222d42',
            windows: generateWindows(width, height)
        };
        buildings.push(newBuilding);
        lastBuilding = newBuilding;
    }
}

function generateBgBuildingsUntil(targetX) {
    let lastX = bgBuildings.length > 0 ? bgBuildings[bgBuildings.length - 1].x + bgBuildings[bgBuildings.length - 1].width : -200;
    while (lastX < targetX) {
        const width = 120 + Math.random() * 180;
        const height = 220 + Math.random() * (canvas.height * 0.55);
        bgBuildings.push({
            x: lastX + (Math.random() * 40),
            y: canvas.height - height,
            width: width,
            height: height + 200
        });
        lastX += width + 20;
    }
}

// Fungsi Tembak Jaring (Web Swing)
function shootWeb() {
    if (player.web.active) return;

    // Titik jangkar jaring ditembakkan secara diagonal ke atas depan
    const direction = keys.left ? -1 : (keys.right ? 1 : player.facing);
    const anchorX = player.x + (direction * (140 + Math.random() * 60));
    const anchorY = Math.max(30, player.y - (180 + Math.random() * 70));

    const dx = anchorX - player.x;
    const dy = anchorY - player.y;
    const distance = Math.hypot(dx, dy);

    player.web.active = true;
    player.web.anchorX = anchorX;
    player.web.anchorY = anchorY;
    player.web.length = distance * 0.92; // Sedikit menarik Spiderman ke atas saat menembak
    player.grounded = false;

    // Beri sedikit dorongan momentum saat mulai berayun
    player.vx += direction * 2.5;
}

function releaseWeb() {
    if (player.web.active) {
        player.web.active = false;
        // Dorongan kecil saat melepas jaring agar lompatan terasa mulus
        player.vy -= 2;
    }
}

// Reset Game
function resetGame() {
    player.x = startX;
    player.y = 200;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.web.active = false;
    cameraX = 0;
    score = 0;
    scoreEl.textContent = '0';
    gameRunning = true;
    gameOverScreen.classList.add('hidden');
    initWorld();
}

restartBtn.addEventListener('click', resetGame);

// ==========================================
// KONTROL KEYBOARD (PC)
// ==========================================
window.addEventListener('keydown', (e) => {
    if (!gameRunning) return;

    if (e.code === 'ArrowLeft') {
        keys.left = true;
        player.facing = -1;
    }
    if (e.code === 'ArrowRight') {
        keys.right = true;
        player.facing = 1;
    }
    if (e.code === 'Space') {
        e.preventDefault();
        if (player.grounded) {
            player.vy = player.jumpPower;
            player.grounded = false;
        } else if (player.web.active) {
            // Lompat dari ayunan jaring (Web-Zip Jump)
            releaseWeb();
            player.vy = player.jumpPower * 0.95;
            player.vx += player.facing * 3;
        }
    }
    if (e.code === 'KeyX') {
        if (!keys.web) {
            keys.web = true;
            shootWeb();
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'KeyX') {
        keys.web = false;
        releaseWeb();
    }
});

// ==========================================
// KONTROL LAYAR SENTUH (HP / MOBILE)
// ==========================================
function bindTouchButton(id, onStart, onEnd) {
    const btn = document.getElementById(id);
    
    const handleStart = (e) => {
        e.preventDefault();
        btn.classList.add('active');
        if (gameRunning) onStart();
    };
    
    const handleEnd = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        if (onEnd) onEnd();
    };

    btn.addEventListener('touchstart', handleStart, { passive: false });
    btn.addEventListener('touchend', handleEnd, { passive: false });
    btn.addEventListener('mousedown', handleStart);
    btn.addEventListener('mouseup', handleEnd);
    btn.addEventListener('mouseleave', handleEnd);
}

bindTouchButton('btn-left', () => {
    keys.left = true;
    player.facing = -1;
}, () => {
    keys.left = false;
});

bindTouchButton('btn-right', () => {
    keys.right = true;
    player.facing = 1;
}, () => {
    keys.right = false;
});

bindTouchButton('btn-jump', () => {
    if (player.grounded) {
        player.vy = player.jumpPower;
        player.grounded = false;
    } else if (player.web.active) {
        releaseWeb();
        player.vy = player.jumpPower * 0.95;
        player.vx += player.facing * 3;
    }
});

bindTouchButton('btn-web', () => {
    keys.web = true;
    shootWeb();
}, () => {
    keys.web = false;
    releaseWeb();
});

// ==========================================
// UPDATE LOGIKA & FISIKA GAME
// ==========================================
function update() {
    if (!gameRunning) return;

    // Gerakan Horizontal
    if (keys.left) {
        player.vx -= player.web.active ? 0.35 : player.speed;
    }
    if (keys.right) {
        player.vx += player.web.active ? 0.35 : player.speed;
    }

    // Terapkan Gravitasi
    player.vy += GRAVITY;

    // Gesekan Tanah vs Udara
    if (player.grounded) {
        player.vx *= FRICTION;
        if (Math.abs(player.vx) > player.maxSpeed) {
            player.vx = Math.sign(player.vx) * player.maxSpeed;
        }
    } else {
        player.vx *= AIR_RESISTANCE;
    }

    // Update Posisi
    player.x += player.vx;
    player.y += player.vy;

    // Logika Fisika Pendulum (Ayunan Jaring)
    if (player.web.active) {
        const dx = player.x - player.web.anchorX;
        const dy = player.y - player.web.anchorY;
        const dist = Math.hypot(dx, dy);

        if (dist > player.web.length) {
            // Tarik posisi Spiderman agar tidak melebihi panjang tali jaring
            const angle = Math.atan2(dy, dx);
            const targetX = player.web.anchorX + Math.cos(angle) * player.web.length;
            const targetY = player.web.anchorY + Math.sin(angle) * player.web.length;

            // Sesuaikan kecepatan berdasarkan tarikan tali (pendulum swing)
            player.vx += (targetX - player.x);
            player.vy += (targetY - player.y);

            player.x = targetX;
            player.y = targetY;
        }
    }

    // Animasi Lari
    if (player.grounded && Math.abs(player.vx) > 0.5) {
        player.runCycle += Math.abs(player.vx) * 0.08;
    } else {
        player.runCycle = 0;
    }

    // Deteksi Tabrakan dengan Atap & Sisi Gedung
    player.grounded = false;
    for (let b of buildings) {
        // Cek apakah berada dalam rentang horizontal gedung
        if (player.x + player.width / 2 > b.x && player.x - player.width / 2 < b.x + b.width) {
            // Mendarat di atas atap gedung
            if (player.y + player.height >= b.y && player.y + player.height - player.vy <= b.y + 18 && player.vy >= 0) {
                player.y = b.y - player.height;
                player.vy = 0;
                player.grounded = true;
                if (player.web.active) releaseWeb();
            }
        }
        
        // Tabrakan dinding samping gedung
        if (player.y + player.height > b.y + 10) {
            // Menabrak sisi kiri gedung
            if (player.x + player.width / 2 > b.x && player.x - player.vx + player.width / 2 <= b.x + 10) {
                player.x = b.x - player.width / 2;
                player.vx = 0;
            }
            // Menabrak sisi kanan gedung
            else if (player.x - player.width / 2 < b.x + b.width && player.x - player.vx - player.width / 2 >= b.x + b.width - 10) {
                player.x = b.x + b.width + player.width / 2;
                player.vx = 0;
            }
        }
    }

    // Batas kiri layar agar tidak mundur terlalu jauh
    if (player.x < cameraX + 30) {
        player.x = cameraX + 30;
        if (player.vx < 0) player.vx = 0;
    }

    // Update Kamera Mengikuti Spiderman
    const targetCamX = player.x - canvas.width * 0.3;
    if (targetCamX > cameraX) {
        cameraX += (targetCamX - cameraX) * 0.12;
    }

    // Generate gedung baru secara terus-menerus
    generateBuildingsUntil(cameraX + canvas.width + 1000);
    generateBgBuildingsUntil(cameraX * 0.4 + canvas.width + 1000);

    // Update Skor Jarak
    const currentDist = Math.max(0, Math.floor((player.x - startX) / 25));
    if (currentDist > score) {
        score = currentDist;
        scoreEl.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem('spidermanHighScore', highScore);
        }
    }

    // Cek Kondisi Game Over (Jatuh ke bawah layar)
    if (player.y > canvas.height + 80) {
        gameRunning = false;
        finalScoreEl.textContent = score;
        gameOverScreen.classList.remove('hidden');
    }
}

// ==========================================
// RENDERING / GAMBAR GRAFIK
// ==========================================
function draw() {
    // Langit Malam Bergradasi
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, '#070b19');
    skyGrad.addColorStop(0.6, '#131d36');
    skyGrad.addColorStop(1, '#261b36');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Bulan Purnama
    ctx.fillStyle = 'rgba(255, 250, 220, 0.9)';
    ctx.beginPath();
    ctx.arc(canvas.width * 0.8, canvas.height * 0.2, 42, 0, Math.PI * 2);
    ctx.fill();

    // Gedung Latar Belakang (Efek Parallax)
    ctx.save();
    ctx.translate(-cameraX * 0.35, 0);
    ctx.fillStyle = '#0f1626';
    for (let bg of bgBuildings) {
        if (bg.x + bg.width > cameraX * 0.35 - 100 && bg.x < cameraX * 0.35 + canvas.width + 100) {
            ctx.fillRect(bg.x, bg.y, bg.width, bg.height);
        }
    }
    ctx.restore();

    // Mulai Kamera Utama
    ctx.save();
    ctx.translate(-cameraX, 0);

    // Gambar Gedung Utama & Jendela
    for (let b of buildings) {
        if (b.x + b.width > cameraX - 100 && b.x < cameraX + canvas.width + 100) {
            // Badan Gedung
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.width, b.height);

            // Garis Atap Gedung
            ctx.fillStyle = '#334463';
            ctx.fillRect(b.x, b.y, b.width, 6);

            // Jendela Gedung
            for (let w of b.windows) {
                ctx.fillStyle = w.lit ? 'rgba(255, 225, 130, 0.65)' : 'rgba(10, 15, 25, 0.6)';
                ctx.fillRect(b.x + w.x, b.y + w.y, 14, 22);
            }
        }
    }

    // Gambar Tali Jaring Spiderman
    if (player.web.active) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(player.x + (player.facing * 8), player.y + 12);
        ctx.lineTo(player.web.anchorX, player.web.anchorY);
        ctx.stroke();

        // Titik Jaring di Atas
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(player.web.anchorX, player.web.anchorY, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Gambar Karakter Spiderman
    drawSpiderman();

    ctx.restore();
}

function drawSpiderman() {
    ctx.save();
    ctx.translate(player.x, player.y + player.height / 2);

    // Miringkan tubuh sesuai kecepatan atau sudut ayunan
    if (player.web.active) {
        const dx = player.web.anchorX - player.x;
        const dy = player.web.anchorY - player.y;
        const swingAngle = Math.atan2(dy, dx) + Math.PI / 2;
        ctx.rotate(swingAngle * 0.6);
    } else if (!player.grounded) {
        ctx.rotate(player.vx * 0.04);
    }

    ctx.scale(player.facing, 1);

    // Kaki (Biru & Sepatu Merah)
    const legSwing = player.grounded ? Math.sin(player.runCycle) * 8 : 6;
    
    // Kaki Belakang
    ctx.strokeStyle = '#0d47a1';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(-4 - legSwing, 20);
    ctx.stroke();

    // Kaki Depan
    ctx.strokeStyle = '#1565c0';
    ctx.beginPath();
    ctx.moveTo(2, 6);
    ctx.lineTo(4 + legSwing, 20);
    ctx.stroke();

    // Badan (Merah & Biru)
    ctx.fillStyle = '#e62429';
    ctx.beginPath();
    ctx.roundRect(-8, -10, 16, 18, 5);
    ctx.fill();

    // Sisi Samping Badan Biru
    ctx.fillStyle = '#1565c0';
    ctx.fillRect(-7, -4, 5, 11);

    // Kepala Spiderman
    ctx.fillStyle = '#e62429';
    ctx.beginPath();
    ctx.arc(1, -16, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Mata Putih Khas Spiderman
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(4.5, -16.5, 4, 2.3, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tangan (Merah)
    ctx.strokeStyle = '#e62429';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    if (player.web.active) {
        // Tangan terangkat menembak jaring
        ctx.lineTo(10, -18);
    } else {
        ctx.lineTo(6 - legSwing * 0.6, 5);
    }
    ctx.stroke();

    ctx.restore();
}

// Game Loop Utama
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Mulai Game
initWorld();
gameLoop();
