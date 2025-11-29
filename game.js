class ChickenBossGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'MENU';
        this.animationId = null;
        this.lastTime = 0;
        
        // Игровые объекты
        this.blackBoss = null;
        this.whiteBoss = null;
        this.minions = [];
        this.bullets = [];
        this.explosions = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupCanvas();
        this.showScreen('menuScreen');
    }
    
    setupEventListeners() {
        document.getElementById('startButton').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restartButton').addEventListener('click', () => {
            this.restartGame();
        });
        
        // Обработка изменения размера окна
        window.addEventListener('resize', () => {
            this.setupCanvas();
        });
    }
    
    setupCanvas() {
        // Можно добавить адаптивность canvas при необходимости
        this.canvas.width = 1024;
        this.canvas.height = 600;
    }
    
    showScreen(screenId) {
        // Скрыть все экраны
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        
        // Показать нужный экран
        document.getElementById(screenId).classList.add('active');
    }
    
    startGame() {
        this.gameState = 'PLAYING';
        this.showScreen('gameScreen');
        
        // Инициализация игровых объектов
        this.blackBoss = new BossChicken(true, this.canvas.width / 4);
        this.whiteBoss = new BossChicken(false, this.canvas.width * 3 / 4);
        this.minions = [];
        this.bullets = [];
        this.explosions = [];
        
        // Создание миньонов
        this.spawnMinions();
        
        // Запуск игрового цикла
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    spawnMinions() {
        // Миньоны чёрного босса
        for (let i = 0; i < 4; i++) {
            this.minions.push(new MinionChicken(true, this.canvas.width));
        }
        
        // Миньоны белого босса
        for (let i = 0; i < 4; i++) {
            this.minions.push(new MinionChicken(false, this.canvas.width));
        }
    }
    
    gameLoop(currentTime = 0) {
        if (this.gameState !== 'PLAYING') return;
        
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Обновление боссов
        this.blackBoss.update(deltaTime, this.whiteBoss, this.bullets);
        this.whiteBoss.update(deltaTime, this.blackBoss, this.bullets);
        
        // Обновление миньонов
        this.minions.forEach(minion => {
            const targetBoss = minion.isBlack ? this.blackBoss : this.whiteBoss;
            minion.update(deltaTime, targetBoss);
        });
        
        // Обновление пуль
        this.bullets.forEach(bullet => {
            bullet.update(deltaTime);
        });
        
        // Обновление взрывов
        this.explosions.forEach(explosion => {
            explosion.update(deltaTime);
        });
        
        // Проверка столкновений
        this.checkCollisions();
        
        // Очистка мёртвых объектов
        this.cleanupObjects();
        
        // Проверка условий победы
        this.checkWinCondition();
        
        // Обновление UI
        this.updateUI();
    }
    
    checkCollisions() {
        // Проверка столкновений пуль с боссами
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // Пули чёрного босса попадают в белого
            if (bullet.isBlack && this.whiteBoss.isAlive) {
                if (this.checkRectCollision(bullet, this.whiteBoss)) {
                    this.whiteBoss.takeDamage(10);
                    this.createExplosion(bullet.x, bullet.y, false);
                    this.bullets.splice(i, 1);
                    continue;
                }
            }
            
            // Пули белого босса попадают в чёрного
            if (!bullet.isBlack && this.blackBoss.isAlive) {
                if (this.checkRectCollision(bullet, this.blackBoss)) {
                    this.blackBoss.takeDamage(10);
                    this.createExplosion(bullet.x, bullet.y, false);
                    this.bullets.splice(i, 1);
                    continue;
                }
            }
            
            // Проверка выхода за границы
            if (bullet.x < 0 || bullet.x > this.canvas.width) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    checkRectCollision(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }
    
    createExplosion(x, y, isLarge = false) {
        this.explosions.push(new Explosion(x, y, isLarge));
    }
    
    cleanupObjects() {
        // Удаление мёртвых миньонов
        this.minions = this.minions.filter(minion => minion.isAlive);
        
        // Удаление завершённых взрывов
        this.explosions = this.explosions.filter(explosion => explosion.isAlive);
        
        // Восстановление миньонов
        if (this.minions.filter(m => m.isBlack).length < 3 && this.blackBoss.isAlive) {
            this.minions.push(new MinionChicken(true, this.canvas.width));
        }
        if (this.minions.filter(m => !m.isBlack).length < 3 && this.whiteBoss.isAlive) {
            this.minions.push(new MinionChicken(false, this.canvas.width));
        }
    }
    
    checkWinCondition() {
        if (!this.blackBoss.isAlive || !this.whiteBoss.isAlive) {
            this.gameState = 'GAME_OVER';
            this.showGameOver();
            cancelAnimationFrame(this.animationId);
        }
    }
    
    showGameOver() {
        const winner = this.blackBoss.isAlive ? 'black' : 'white';
        const messageElement = document.getElementById('winnerMessage');
        
        if (winner === 'black') {
            messageElement.textContent = 'Победил Тёмный Босс!';
            messageElement.className = 'winner-message winner-black';
        } else {
            messageElement.textContent = 'Победил Светлый Босс!';
            messageElement.className = 'winner-message winner-white';
        }
        
        this.showScreen('gameOverScreen');
    }
    
    updateUI() {
        document.getElementById('blackHealth').textContent = this.blackBoss.health;
        document.getElementById('whiteHealth').textContent = this.whiteBoss.health;
        
        document.getElementById('blackHealthBar').style.width = this.blackBoss.health + '%';
        document.getElementById('whiteHealthBar').style.width = this.whiteBoss.health + '%';
    }
    
    render() {
        // Очистка canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Отрисовка разделительной линии
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(this.canvas.width / 2, 0);
        this.ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        this.ctx.stroke();
        
        // Отрисовка объектов
        this.minions.forEach(minion => minion.render(this.ctx));
        this.bullets.forEach(bullet => bullet.render(this.ctx));
        this.explosions.forEach(explosion => explosion.render(this.ctx));
        
        if (this.blackBoss.isAlive) {
            this.blackBoss.render(this.ctx);
        }
        if (this.whiteBoss.isAlive) {
            this.whiteBoss.render(this.ctx);
        }
    }
    
    restartGame() {
        this.startGame();
    }
}

class BossChicken {
    constructor(isBlack, x) {
        this.isBlack = isBlack;
        this.x = x;
        this.y = 250;
        this.width = 100;
        this.height = 120;
        this.health = 100;
        this.isAlive = true;
        this.attackTimer = 0;
        this.attackCooldown = 2000; // 2 секунды
        this.animationTimer = 0;
        this.speed = 1;
    }
    
    update(deltaTime, enemy, bullets) {
        if (!this.isAlive) return;
        
        this.animationTimer += deltaTime;
        this.attackTimer += deltaTime;
        
        // Движение к противнику
        const targetX = enemy.x + (this.isBlack ? 200 : -200);
        if (Math.abs(this.x - targetX) > 50) {
            this.x += (targetX > this.x ? 1 : -1) * this.speed;
        }
        
        // Случайное вертикальное движение
        if (Math.random() < 0.01) {
            this.y += (Math.random() - 0.5) * 50;
            this.y = Math.max(100, Math.min(400, this.y));
        }
        
        // Атака
        if (this.attackTimer >= this.attackCooldown) {
            this.attack(bullets);
            this.attackTimer = 0;
        }
    }
    
    attack(bullets) {
        const bulletX = this.x + (this.isBlack ? this.width : 0);
        const bulletY = this.y + this.height / 2;
        const direction = this.isBlack ? 1 : -1;
        
        bullets.push(new Bullet(bulletX, bulletY, direction, this.isBlack));
    }
    
    takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
        if (this.health <= 0) {
            this.isAlive = false;
        }
    }
    
    render(ctx) {
        const wingFlap = Math.sin(this.animationTimer * 0.01) * 5;
        
        // Тело
        ctx.fillStyle = this.isBlack ? '#333' : '#fff';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Голова
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y - 10, 25, 0, Math.PI * 2);
        ctx.fill();
        
        // Глаза
        ctx.fillStyle = this.isBlack ? '#f00' : '#00f';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 10, this.y - 15, 6, 0, Math.PI * 2);
        ctx.arc(this.x + this.width / 2 + 10, this.y - 15, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Клюв
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y + 5);
        ctx.lineTo(this.x + this.width / 2 - 8, this.y + 20);
        ctx.lineTo(this.x + this.width / 2 + 8, this.y + 20);
        ctx.closePath();
        ctx.fill();
        
        // Крылья
        ctx.fillStyle = this.isBlack ? '#555' : '#ddd';
        ctx.fillRect(this.x - 15, this.y + 20, 15, 40 + wingFlap);
        ctx.fillRect(this.x + this.width, this.y + 20, 15, 40 - wingFlap);
        
        // Ноги
        ctx.fillStyle = '#ff0';
        ctx.fillRect(this.x + 20, this.y + this.height, 5, 20);
        ctx.fillRect(this.x + this.width - 25, this.y + this.height, 5, 20);
        
        // Особенности босса
        if (this.isBlack) {
            // Рога для чёрного босса
            ctx.fillStyle = '#800';
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2 - 15, this.y - 35);
            ctx.lineTo(this.x + this.width / 2 - 25, this.y - 50);
            ctx.lineTo(this.x + this.width / 2 - 10, this.y - 35);
            ctx.closePath();
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2 + 15, this.y - 35);
            ctx.lineTo(this.x + this.width / 2 + 25, this.y - 50);
            ctx.lineTo(this.x + this.width / 2 + 10, this.y - 35);
            ctx.closePath();
            ctx.fill();
        } else {
            // Гребень для белого босса
            ctx.fillStyle = '#f00';
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2, this.y - 35);
            ctx.lineTo(this.x + this.width / 2 - 12, this.y - 25);
            ctx.lineTo(this.x + this.width / 2 - 8, this.y - 40);
            ctx.lineTo(this.x + this.width / 2, this.y - 30);
            ctx.lineTo(this.x + this.width / 2 + 8, this.y - 40);
            ctx.lineTo(this.x + this.width / 2 + 12, this.y - 25);
            ctx.closePath();
            ctx.fill();
        }
    }
}

class MinionChicken {
    constructor(isBlack, canvasWidth) {
        this.isBlack = isBlack;
        this.width = 50;
        this.height = 60;
        this.x = isBlack ? 
            Math.random() * (canvasWidth / 2 - 100) + 50 :
            Math.random() * (canvasWidth / 2 - 100) + canvasWidth / 2 + 50;
        this.y = Math.random() * 300 + 150;
        this.speedX = (Math.random() - 0.5) * 2;
        this.speedY = (Math.random() - 0.5) * 2;
        this.isAlive = true;
        this.animationTimer = 0;
    }
    
    update(deltaTime, targetBoss) {
        if (!this.isAlive) return;
        
        this.animationTimer += deltaTime;
        
        // Движение к боссу для защиты
        const targetX = targetBoss.x + (Math.random() - 0.5) * 100;
        const targetY = targetBoss.y + (Math.random() - 0.5) * 50;
        
        this.speedX += (targetX - this.x) * 0.001;
        this.speedY += (targetY - this.y) * 0.001;
        
        // Ограничение скорости
        this.speedX = Math.max(-2, Math.min(2, this.speedX));
        this.speedY = Math.max(-2, Math.min(2, this.speedY));
        
        this.x += this.speedX;
        this.y += this.speedY;
        
        // Границы
        const minX = this.isBlack ? 50 : 512 + 50;
        const maxX = this.isBlack ? 512 - 50 : 974;
        
        if (this.x < minX || this.x > maxX) this.speedX *= -1;
        if (this.y < 100 || this.y > 500) this.speedY *= -1;
    }
    
    render(ctx) {
        const legMove = Math.sin(this.animationTimer * 0.01) * 3;
        
        // Тело
        ctx.fillStyle = this.isBlack ? '#666' : '#eee';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Голова
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y - 8, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // Глаза
        ctx.fillStyle = this.isBlack ? '#f00' : '#00f';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 6, this.y - 10, 4, 0, Math.PI * 2);
        ctx.arc(this.x + this.width / 2 + 6, this.y - 10, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Клюв
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y + 2);
        ctx.lineTo(this.x + this.width / 2 - 5, this.y + 12);
        ctx.lineTo(this.x + this.width / 2 + 5, this.y + 12);
        ctx.closePath();
        ctx.fill();
        
        // Ноги
        ctx.fillStyle = '#ff0';
        ctx.fillRect(this.x + 10, this.y + this.height, 3, 15 + legMove);
        ctx.fillRect(this.x + this.width - 13, this.y + this.height, 3, 15 - legMove);
    }
}

class Bullet {
    constructor(x, y, direction, isBlack) {
        this.x = x;
        this.y = y;
        this.width = 10;
        this.height = 5;
        this.speed = 5 * direction;
        this.isBlack = isBlack;
    }
    
    update(deltaTime) {
        this.x += this.speed;
    }
    
    render(ctx) {
        ctx.fillStyle = this.isBlack ? '#f00' : '#00f';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Свечение
        ctx.fillStyle = this.isBlack ? '#f88' : '#88f';
        ctx.fillRect(this.x + 2, this.y + 1, this.width - 4, this.height - 2);
    }
}

class Explosion {
    constructor(x, y, isLarge = false) {
        this.x = x;
        this.y = y;
        this.radius = 5;
        this.maxRadius = isLarge ? 60 : 30;
        this.growthRate = isLarge ? 2 : 1.5;
        this.isAlive = true;
    }
    
    update(deltaTime) {
        this.radius += this.growthRate;
        if (this.radius >= this.maxRadius) {
            this.isAlive = false;
        }
    }
    
    render(ctx) {
        const gradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.radius
        );
        
        gradient.addColorStop(0, 'rgba(255, 255, 0, 0.8)');
        gradient.addColorStop(0.5, 'rgba(255, 100, 0, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Запуск игры при загрузке страницы
window.addEventListener('load', () => {
    new ChickenBossGame();
});