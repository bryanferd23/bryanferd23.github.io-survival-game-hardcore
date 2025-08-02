class WildernessSurvival {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.gameState = 'menu'; // menu, playing, paused, gameOver
        this.day = 1;
        this.timeOfDay = 0; // 0-24 hours
        this.weather = 'clear'; // clear, rain, snow
        this.bestDays = localStorage.getItem('bestDays') || 0;
        
        // Player stats
        this.player = {
            x: 1000, // Center of world
            y: 1000, // Center of world
            size: 20,
            speed: 3,
            hunger: 100,
            thirst: 100,
            energy: 100,
            health: 100,
            maxStats: 100
        };
        
        // Player movement
        this.keys = {};
        this.mousePos = { x: 0, y: 0 };
        
        // Game world
        this.worldSize = { width: 2000, height: 2000 };
        this.camera = { x: 0, y: 0 };
        
        // Resources and items
        this.resources = [];
        this.animals = [];
        this.inventory = {};
        this.maxInventorySlots = 16;
        
        // Crafting recipes
        this.craftingRecipes = {
            'wooden_axe': { wood: 3, stone: 1, result: '🪓', name: 'Wooden Axe' },
            'spear': { wood: 2, stone: 1, result: '🔱', name: 'Spear' },
            'shelter': { wood: 10, stone: 5, result: '🏠', name: 'Shelter' },
            'campfire': { wood: 5, stone: 3, result: '🔥', name: 'Campfire' },
            'water_collector': { wood: 4, result: '🪣', name: 'Water Collector' },
            'berry_bush': { berry: 3, result: '🫐', name: 'Berry Farm' }
        };
        
        // Tools and their effectiveness
        this.tools = {
            'wooden_axe': { type: 'wood', efficiency: 2 },
            'spear': { type: 'hunt', efficiency: 3 }
        };
        
        // Game settings
        this.statDecayRate = {
            hunger: 0.02,
            thirst: 0.03,
            energy: 0.01
        };
        
        this.gameTime = 0;
        this.lastTime = 0;
        
        this.setupEventListeners();
        this.initializeWorld();
        this.updateUI();
        
        // Initialize game immediately for testing
        console.log('Game initialized with', this.resources.length, 'resources');
        
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === 'p' || e.key === 'P') this.togglePause();
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse events
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mousePos.x = e.clientX - rect.left;
            this.mousePos.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState === 'playing') {
                this.handleMouseClick(e);
            }
        });
        
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing') {
                this.handleRightClick(e);
            }
        });
        
        // Button events
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('menuBtn').addEventListener('click', () => this.showMenu());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('exitBtn').addEventListener('click', () => this.showMenu());
        document.getElementById('helpBtn').addEventListener('click', () => this.showHelp());
        document.getElementById('soundBtn').addEventListener('click', () => this.toggleSound());
    }
    
    initializeWorld() {
        this.resources = [];
        this.animals = [];
        
        // Generate trees
        for (let i = 0; i < 150; i++) {
            this.resources.push({
                type: 'tree',
                x: Math.random() * this.worldSize.width,
                y: Math.random() * this.worldSize.height,
                icon: '🌲',
                health: 3,
                drops: { wood: 2 }
            });
        }
        
        // Generate rocks
        for (let i = 0; i < 100; i++) {
            this.resources.push({
                type: 'rock',
                x: Math.random() * this.worldSize.width,
                y: Math.random() * this.worldSize.height,
                icon: '🪨',
                health: 2,
                drops: { stone: 1 }
            });
        }
        
        // Generate berry bushes
        for (let i = 0; i < 80; i++) {
            this.resources.push({
                type: 'berry_bush',
                x: Math.random() * this.worldSize.width,
                y: Math.random() * this.worldSize.height,
                icon: '🫐',
                health: 1,
                drops: { berry: 2 }
            });
        }
        
        // Generate water sources
        for (let i = 0; i < 20; i++) {
            this.resources.push({
                type: 'water',
                x: Math.random() * this.worldSize.width,
                y: Math.random() * this.worldSize.height,
                icon: '💧',
                health: Infinity,
                drops: { water: 1 }
            });
        }
        
        // Generate animals
        for (let i = 0; i < 30; i++) {
            this.animals.push({
                type: 'rabbit',
                x: Math.random() * this.worldSize.width,
                y: Math.random() * this.worldSize.height,
                icon: '🐰',
                health: 1,
                speed: 2,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                drops: { meat: 2 }
            });
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.day = 1;
        this.timeOfDay = 6; // Start at morning
        this.player = {
            x: 1000, // Center of world
            y: 1000, // Center of world
            size: 20,
            speed: 3,
            hunger: 100,
            thirst: 100,
            energy: 100,
            health: 100,
            maxStats: 100
        };
        this.inventory = {};
        this.initializeWorld();
        this.hideAllScreens();
        this.updateInventoryUI();
        this.updateCraftingUI();
    }
    
    restartGame() {
        this.startGame();
    }
    
    showMenu() {
        this.gameState = 'menu';
        this.showScreen('startScreen');
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.showScreen('pauseScreen');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hideAllScreens();
        }
    }
    
    showScreen(screenId) {
        this.hideAllScreens();
        document.getElementById(screenId).classList.add('active');
    }
    
    hideAllScreens() {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
    }
    
    gameOver(cause) {
        this.gameState = 'gameOver';
        
        if (this.day > this.bestDays) {
            this.bestDays = this.day;
            localStorage.setItem('bestDays', this.bestDays);
        }
        
        document.getElementById('finalDays').textContent = this.day;
        document.getElementById('bestDays').textContent = this.bestDays;
        document.getElementById('deathCause').textContent = cause;
        
        this.showScreen('gameOverScreen');
    }
    
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        this.updateTime(deltaTime);
        this.updatePlayer(deltaTime);
        this.updateAnimals(deltaTime);
        this.updateStats(deltaTime);
        this.updateCamera();
        this.updateWeather();
        this.checkGameOver();
        this.updateUI();
    }
    
    updateTime(deltaTime) {
        this.gameTime += deltaTime;
        this.timeOfDay += deltaTime * 0.01; // 1 game day = 100 seconds
        
        if (this.timeOfDay >= 24) {
            this.timeOfDay = 0;
            this.day++;
        }
        
        // Update time display
        const timeProgress = (this.timeOfDay / 24) * 100;
        document.getElementById('timeProgress').style.width = `${timeProgress}%`;
        
        const timeLabels = ['Night', 'Night', 'Night', 'Dawn', 'Dawn', 'Morning', 
                           'Morning', 'Day', 'Day', 'Day', 'Day', 'Day',
                           'Day', 'Day', 'Day', 'Day', 'Evening', 'Evening',
                           'Dusk', 'Dusk', 'Night', 'Night', 'Night', 'Night'];
        document.getElementById('timeOfDay').textContent = timeLabels[Math.floor(this.timeOfDay)];
        document.getElementById('dayCount').textContent = this.day;
    }
    
    updatePlayer(deltaTime) {
        let dx = 0, dy = 0;
        
        if (this.keys['w'] || this.keys['arrowup']) dy = -1;
        if (this.keys['s'] || this.keys['arrowdown']) dy = 1;
        if (this.keys['a'] || this.keys['arrowleft']) dx = -1;
        if (this.keys['d'] || this.keys['arrowright']) dx = 1;
        
        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }
        
        // Apply movement
        this.player.x += dx * this.player.speed;
        this.player.y += dy * this.player.speed;
        
        // Keep player in world bounds
        this.player.x = Math.max(this.player.size, Math.min(this.worldSize.width - this.player.size, this.player.x));
        this.player.y = Math.max(this.player.size, Math.min(this.worldSize.height - this.player.size, this.player.y));
    }
    
    updateAnimals(deltaTime) {
        this.animals.forEach(animal => {
            // Simple AI movement
            animal.x += animal.vx;
            animal.y += animal.vy;
            
            // Bounce off world edges
            if (animal.x <= 0 || animal.x >= this.worldSize.width) animal.vx *= -1;
            if (animal.y <= 0 || animal.y >= this.worldSize.height) animal.vy *= -1;
            
            // Random direction changes
            if (Math.random() < 0.02) {
                animal.vx = (Math.random() - 0.5) * animal.speed;
                animal.vy = (Math.random() - 0.5) * animal.speed;
            }
            
            // Run away from player
            const dx = animal.x - this.player.x;
            const dy = animal.y - this.player.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 100) {
                animal.vx += (dx / distance) * 0.5;
                animal.vy += (dy / distance) * 0.5;
            }
        });
    }
    
    updateStats(deltaTime) {
        // Decay stats over time
        this.player.hunger = Math.max(0, this.player.hunger - this.statDecayRate.hunger * deltaTime);
        this.player.thirst = Math.max(0, this.player.thirst - this.statDecayRate.thirst * deltaTime);
        
        // Energy decay based on activity
        let energyDecay = this.statDecayRate.energy;
        if (this.keys['w'] || this.keys['s'] || this.keys['a'] || this.keys['d']) {
            energyDecay *= 3; // Moving costs more energy
        }
        
        // Night time energy recovery
        if (this.timeOfDay >= 22 || this.timeOfDay <= 6) {
            energyDecay *= -0.5; // Recover energy at night
        }
        
        this.player.energy = Math.max(0, Math.min(100, this.player.energy - energyDecay * deltaTime));
        
        // Health effects from low stats
        if (this.player.hunger <= 0) {
            this.player.health = Math.max(0, this.player.health - 0.1 * deltaTime);
        }
        if (this.player.thirst <= 0) {
            this.player.health = Math.max(0, this.player.health - 0.15 * deltaTime);
        }
        if (this.player.energy <= 0) {
            this.player.health = Math.max(0, this.player.health - 0.05 * deltaTime);
        }
        
        // Weather effects
        if (this.weather === 'rain') {
            this.player.thirst = Math.min(100, this.player.thirst + 0.02 * deltaTime);
        }
        if (this.weather === 'snow') {
            this.player.energy = Math.max(0, this.player.energy - 0.02 * deltaTime);
        }
    }
    
    updateCamera() {
        // Center camera on player
        this.camera.x = this.player.x - this.canvas.width / 2;
        this.camera.y = this.player.y - this.canvas.height / 2;
        
        // Keep camera in world bounds
        this.camera.x = Math.max(0, Math.min(this.worldSize.width - this.canvas.width, this.camera.x));
        this.camera.y = Math.max(0, Math.min(this.worldSize.height - this.canvas.height, this.camera.y));
    }
    
    updateWeather() {
        // Random weather changes
        if (Math.random() < 0.001) {
            const weathers = ['clear', 'rain', 'snow'];
            this.weather = weathers[Math.floor(Math.random() * weathers.length)];
            
            const overlay = document.getElementById('weatherOverlay');
            overlay.className = 'weather-overlay ' + this.weather;
        }
    }
    
    checkGameOver() {
        if (this.player.health <= 0) {
            if (this.player.hunger <= 0) this.gameOver('Starvation');
            else if (this.player.thirst <= 0) this.gameOver('Dehydration');
            else if (this.player.energy <= 0) this.gameOver('Exhaustion');
            else this.gameOver('Unknown causes');
        }
    }
    
    handleMouseClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left + this.camera.x;
        const clickY = e.clientY - rect.top + this.camera.y;
        
        // Check for resource gathering
        this.resources.forEach((resource, index) => {
            const dx = clickX - resource.x;
            const dy = clickY - resource.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 30) {
                this.gatherResource(resource, index);
            }
        });
        
        // Check for animal hunting
        this.animals.forEach((animal, index) => {
            const dx = clickX - animal.x;
            const dy = clickY - animal.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 25 && this.inventory['spear']) {
                this.huntAnimal(animal, index);
            }
        });
    }
    
    handleRightClick(e) {
        // Use/consume items
        const rect = this.canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left + this.camera.x;
        const clickY = e.clientY - rect.top + this.camera.y;
        
        // Check if clicking on consumable items in inventory
        if (this.inventory['berry'] && this.inventory['berry'] > 0) {
            this.consumeItem('berry');
        } else if (this.inventory['meat'] && this.inventory['meat'] > 0) {
            this.consumeItem('meat');
        } else if (this.inventory['water'] && this.inventory['water'] > 0) {
            this.consumeItem('water');
        }
    }
    
    gatherResource(resource, index) {
        const playerDistance = Math.sqrt(
            (this.player.x - resource.x) ** 2 + (this.player.y - resource.y) ** 2
        );
        
        if (playerDistance > 50) return;
        
        // Apply tool efficiency
        let efficiency = 1;
        if (resource.type === 'tree' && this.inventory['wooden_axe']) {
            efficiency = this.tools['wooden_axe'].efficiency;
        }
        
        resource.health -= efficiency;
        
        if (resource.health <= 0) {
            // Add resources to inventory
            Object.entries(resource.drops).forEach(([item, amount]) => {
                this.addToInventory(item, amount * efficiency);
            });
            
            this.showActionMessage(`Gathered ${resource.icon}`, 'success');
            this.resources.splice(index, 1);
            
            // Respawn resource after some time
            setTimeout(() => {
                if (this.gameState === 'playing') {
                    this.resources.push({
                        ...resource,
                        x: Math.random() * this.worldSize.width,
                        y: Math.random() * this.worldSize.height,
                        health: resource.type === 'tree' ? 3 : resource.type === 'rock' ? 2 : 1
                    });
                }
            }, 10000 + Math.random() * 20000);
        }
        
        this.updateInventoryUI();
    }
    
    huntAnimal(animal, index) {
        const playerDistance = Math.sqrt(
            (this.player.x - animal.x) ** 2 + (this.player.y - animal.y) ** 2
        );
        
        if (playerDistance > 60) return;
        
        // Add meat to inventory
        Object.entries(animal.drops).forEach(([item, amount]) => {
            this.addToInventory(item, amount);
        });
        
        this.showActionMessage(`Hunted ${animal.icon}`, 'success');
        this.animals.splice(index, 1);
        
        // Respawn animal after some time
        setTimeout(() => {
            if (this.gameState === 'playing') {
                this.animals.push({
                    ...animal,
                    x: Math.random() * this.worldSize.width,
                    y: Math.random() * this.worldSize.height,
                    vx: (Math.random() - 0.5) * animal.speed,
                    vy: (Math.random() - 0.5) * animal.speed
                });
            }
        }, 30000 + Math.random() * 60000);
        
        this.updateInventoryUI();
    }
    
    consumeItem(item) {
        if (!this.inventory[item] || this.inventory[item] <= 0) return;
        
        this.inventory[item]--;
        if (this.inventory[item] <= 0) {
            delete this.inventory[item];
        }
        
        // Apply item effects
        switch (item) {
            case 'berry':
                this.player.hunger = Math.min(100, this.player.hunger + 15);
                this.showActionMessage('Ate berries (+15 hunger)', 'success');
                break;
            case 'meat':
                this.player.hunger = Math.min(100, this.player.hunger + 30);
                this.player.health = Math.min(100, this.player.health + 5);
                this.showActionMessage('Ate meat (+30 hunger, +5 health)', 'success');
                break;
            case 'water':
                this.player.thirst = Math.min(100, this.player.thirst + 25);
                this.showActionMessage('Drank water (+25 thirst)', 'success');
                break;
        }
        
        this.updateInventoryUI();
    }
    
    addToInventory(item, amount) {
        if (!this.inventory[item]) this.inventory[item] = 0;
        this.inventory[item] += amount;
    }
    
    craftItem(recipeKey) {
        const recipe = this.craftingRecipes[recipeKey];
        if (!recipe) return;
        
        // Check if player has required materials
        for (const [material, required] of Object.entries(recipe)) {
            if (material === 'result' || material === 'name') continue;
            if (!this.inventory[material] || this.inventory[material] < required) {
                this.showActionMessage(`Not enough ${material}`, 'warning');
                return;
            }
        }
        
        // Remove materials from inventory
        for (const [material, required] of Object.entries(recipe)) {
            if (material === 'result' || material === 'name') continue;
            this.inventory[material] -= required;
            if (this.inventory[material] <= 0) {
                delete this.inventory[material];
            }
        }
        
        // Add crafted item to inventory
        this.addToInventory(recipeKey, 1);
        this.showActionMessage(`Crafted ${recipe.name}`, 'success');
        
        this.updateInventoryUI();
        this.updateCraftingUI();
    }
    
    updateInventoryUI() {
        const inventoryGrid = document.getElementById('inventoryGrid');
        inventoryGrid.innerHTML = '';
        
        const itemIcons = {
            wood: '🪵', stone: '🪨', berry: '🫐', meat: '🥩', water: '💧',
            wooden_axe: '🪓', spear: '🔱', shelter: '🏠', campfire: '🔥',
            water_collector: '🪣', berry_bush: '🌿'
        };
        
        for (let i = 0; i < this.maxInventorySlots; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            
            const items = Object.keys(this.inventory);
            if (i < items.length) {
                const item = items[i];
                const count = this.inventory[item];
                
                slot.classList.add('occupied');
                slot.innerHTML = `
                    <div class="item-icon">${itemIcons[item] || '❓'}</div>
                    <div class="item-count">${count}</div>
                `;
            }
            
            inventoryGrid.appendChild(slot);
        }
    }
    
    updateCraftingUI() {
        const craftingRecipes = document.getElementById('craftingRecipes');
        craftingRecipes.innerHTML = '';
        
        Object.entries(this.craftingRecipes).forEach(([key, recipe]) => {
            const recipeDiv = document.createElement('div');
            recipeDiv.className = 'recipe';
            
            // Check if recipe is available
            let canCraft = true;
            for (const [material, required] of Object.entries(recipe)) {
                if (material === 'result' || material === 'name') continue;
                if (!this.inventory[material] || this.inventory[material] < required) {
                    canCraft = false;
                    break;
                }
            }
            
            if (canCraft) recipeDiv.classList.add('available');
            
            const requirements = Object.entries(recipe)
                .filter(([key]) => key !== 'result' && key !== 'name')
                .map(([material, required]) => `${material}: ${required}`)
                .join(', ');
            
            recipeDiv.innerHTML = `
                <div class="recipe-header">
                    <span class="recipe-name">${recipe.name}</span>
                    <span class="recipe-result">${recipe.result}</span>
                </div>
                <div class="recipe-requirements">${requirements}</div>
            `;
            
            recipeDiv.addEventListener('click', () => {
                if (canCraft) this.craftItem(key);
            });
            
            craftingRecipes.appendChild(recipeDiv);
        });
    }
    
    showActionMessage(message, type = 'success') {
        const messagesContainer = document.getElementById('actionMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `action-message ${type}`;
        messageDiv.textContent = message;
        
        messagesContainer.appendChild(messageDiv);
        
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 3000);
    }
    
    updateUI() {
        // Update vital bars
        document.getElementById('hungerBar').style.width = `${this.player.hunger}%`;
        document.getElementById('thirstBar').style.width = `${this.player.thirst}%`;
        document.getElementById('energyBar').style.width = `${this.player.energy}%`;
        document.getElementById('healthBar').style.width = `${this.player.health}%`;
    }
    
    render() {
        // Clear canvas with background
        this.ctx.fillStyle = this.getBackgroundColor();
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grass texture
        this.drawGrass();
        
        // Only draw if game is playing
        if (this.gameState === 'playing') {
            // Draw resources
            this.resources.forEach(resource => {
                this.drawWorldObject(resource);
            });
            
            // Draw animals
            this.animals.forEach(animal => {
                this.drawWorldObject(animal);
            });
            
            // Draw player
            this.drawPlayer();
            
            // Draw UI elements
            this.drawMinimap();
        }
    }
    
    getBackgroundColor() {
        const hour = Math.floor(this.timeOfDay);
        if (hour >= 6 && hour < 18) {
            return '#98FB98'; // Day - light green
        } else if (hour >= 18 && hour < 22) {
            return '#8FBC8F'; // Evening - dark sea green
        } else {
            return '#2F4F4F'; // Night - dark slate gray
        }
    }
    
    drawGrass() {
        const hour = Math.floor(this.timeOfDay);
        this.ctx.fillStyle = hour >= 6 && hour < 18 ? '#228B22' : '#006400';
        
        // Draw grass patches
        for (let x = 0; x < this.canvas.width; x += 20) {
            for (let y = 0; y < this.canvas.height; y += 20) {
                if (Math.random() < 0.4) {
                    this.ctx.fillRect(x, y, 3, 6);
                    this.ctx.fillRect(x + 2, y + 1, 3, 6);
                }
            }
        }
    }
    
    drawWorldObject(obj) {
        const screenX = obj.x - this.camera.x;
        const screenY = obj.y - this.camera.y;
        
        // Only draw if on screen
        if (screenX > -50 && screenX < this.canvas.width + 50 &&
            screenY > -50 && screenY < this.canvas.height + 50) {
            
            // Draw shadow/background for better visibility
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(screenX - 15, screenY - 15, 30, 30);
            
            // Draw object icon
            this.ctx.font = '28px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillStyle = '#000';
            this.ctx.fillText(obj.icon, screenX + 1, screenY + 1); // Shadow
            this.ctx.fillStyle = '#fff';
            this.ctx.fillText(obj.icon, screenX, screenY); // Main icon
        }
    }
    
    drawPlayer() {
        const screenX = this.player.x - this.camera.x;
        const screenY = this.player.y - this.camera.y;
        
        // Player shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        this.ctx.beginPath();
        this.ctx.arc(screenX, screenY + this.player.size/2, this.player.size/2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Player body (circle)
        this.ctx.fillStyle = '#8B4513';
        this.ctx.beginPath();
        this.ctx.arc(screenX, screenY, this.player.size/2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Player outline
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Player face
        this.ctx.font = '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillStyle = '#000';
        this.ctx.fillText('🧑', screenX + 1, screenY + 1); // Shadow
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText('🧑', screenX, screenY); // Main icon
        
        // Health indicator
        if (this.player.health < 100) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(screenX - 20, screenY - 30, 40, 6);
            this.ctx.fillStyle = this.player.health > 50 ? '#32CD32' : this.player.health > 25 ? '#FFD700' : '#FF4444';
            this.ctx.fillRect(screenX - 19, screenY - 29, (this.player.health / 100) * 38, 4);
        }
    }
    
    drawMinimap() {
        const minimapSize = 120;
        const minimapX = this.canvas.width - minimapSize - 10;
        const minimapY = 10;
        
        // Minimap background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(minimapX, minimapY, minimapSize, minimapSize);
        
        // Minimap border
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(minimapX, minimapY, minimapSize, minimapSize);
        
        // Player position on minimap
        const playerMinimapX = minimapX + (this.player.x / this.worldSize.width) * minimapSize;
        const playerMinimapY = minimapY + (this.player.y / this.worldSize.height) * minimapSize;
        
        this.ctx.fillStyle = 'red';
        this.ctx.fillRect(playerMinimapX - 2, playerMinimapY - 2, 4, 4);
    }
    
    showHelp() {
        this.showActionMessage('Use WASD to move, click to gather, right-click to consume', 'success');
    }
    
    toggleSound() {
        this.showActionMessage('Sound toggled', 'success');
    }
    
    gameLoop(currentTime) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new WildernessSurvival();
});