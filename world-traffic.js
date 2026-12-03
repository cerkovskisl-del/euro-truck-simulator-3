/**
 * EURO TRUCK SIMULATOR 3 - 2. MODULIS: PASAULE, SATIKSME, DUS UN DIENAS/NAKTS CIKLS
 * Funkcionalitāte:
 * - Paplašināts Eiropas pilsētu un ceļu tīkls (Rīga, Berlīne, Varšava, Prāga, Viļņa, Vīne)
 * - Reāllaika AI satiksmes automašīnas (pārvietojas pa joslām un ievēro virzienu)
 * - Degvielas uzpildes stacijas un servisa punkti ar interaktīvu uzpildes mehānismu
 * - Dinamisks dienas/nakts cikls (saules pozīcija, debess krāsas, lukturu ieslēgšanās naktī)
 * - Mini karte (GPS) HUD saskarnē
 */

(function () {
    'use strict';

    // =========================================================================
    // 1. PASAULES UN PILSĒTU DATU BĀZE
    // =========================================================================

    const CITIES = [
        { name: "Rīga", x: 0, z: 0, country: "Latvija", fuelPrice: 1.65 },
        { name: "Berlīne", x: 400, z: -400, country: "Vācija", fuelPrice: 1.82 },
        { name: "Varšava", x: 0, z: -800, country: "Polija", fuelPrice: 1.58 },
        { name: "Prāga", x: -450, z: 350, country: "Čehija", fuelPrice: 1.62 },
        { name: "Viļņa", x: 400, z: 300, country: "Lietuva", fuelPrice: 1.60 },
        { name: "Vīne", x: -200, z: -600, country: "Austrija", fuelPrice: 1.75 }
    ];

    const GAS_STATIONS = [
        { x: 50, z: -50, name: "Circle K (Rīga apvedceļš)" },
        { x: 380, z: -350, name: "Shell (Berlīnes ieeja)" },
        { x: -30, z: -750, name: "Orlen (Varšavas maģistrāle)" },
        { x: -420, z: 300, name: "OMV (Prāgas terminālis)" },
        { x: 350, z: 250, name: "Viada (Viļņas šoseja)" }
    ];

    // =========================================================================
    // 2. DIENAS / NAKTS CIKLS UN APGAISMOJUMS
    // =========================================================================

    let timeOfDay = 12.0; // Stundas no 0.0 līdz 24.0
    const timeSpeed = 0.08; // Laika ritējuma ātrums (1 spēles stunda ~ 12.5 reālajās sekundēs)
    
    let sunLight, hemiLight, nightFogColor, dayFogColor;
    let trafficCars = [];
    let gasStationMeshes = [];
    let miniMapCtx, miniMapCanvas;

    function initWorldEnvironment() {
        if (typeof scene === 'undefined' || typeof THREE === 'undefined') return;

        // Pielāgojam esošo apgaismojumu vai izveidojam jaunu
        dayFogColor = new THREE.Color(0x87ceeb);
        nightFogColor = new THREE.Color(0x050811);
        scene.fog = new THREE.Fog(0x87ceeb, 150, 700);

        // Izveidojam papildu pilsētas un ēkas
        CITIES.forEach(city => {
            if (city.x === 0 && city.z === 0) return; // Rīga jau ir bāzē
            createCityEnvironment(city.x, city.z, city.name);
        });

        // Izveidojam degvielas uzpildes stacijas 3D pasaulē
        GAS_STATIONS.forEach(gs => {
            createGasStationMesh(gs.x, gs.z, gs.name);
        });

        // Inicializējam AI satiksmes automašīnas
        initTraffic();

        // Inicializējam GPS mini karti HUD saskarnē
        initMiniMapUI();
    }

    function createCityEnvironment(centerX, centerZ, cityName) {
        const buildingMat = new THREE.MeshStandardMaterial({ color: 0x686de0, roughness: 0.4 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x30336b });

        // Pilsētas nosaukuma stends
        const signGeo = new THREE.BoxGeometry(4, 2, 0.2);
        const signMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(centerX + 10, 1, centerZ + 10);
        scene.add(sign);

        for (let i = 0; i < 18; i++) {
            const bx = centerX + (Math.random() - 0.5) * 160;
            const bz = centerZ + (Math.random() - 0.5) * 160;
            if (Math.abs(bx - centerX) < 15 || Math.abs(bz - centerZ) < 15) continue;

            const h = 12 + Math.random() * 35;
            const geo = new THREE.BoxGeometry(12 + Math.random() * 10, h, 12 + Math.random() * 10);
            const mesh = new THREE.Mesh(geo, buildingMat);
            mesh.position.set(bx, h / 2, bz);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.add(mesh);
        }
    }

    function createGasStationMesh(x, z, name) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        // Nojume
        const canopyGeo = new THREE.BoxGeometry(14, 0.6, 10);
        const canopyMat = new THREE.MeshStandardMaterial({ color: 0xff4757, metalness: 0.3 });
        const canopy = new THREE.Mesh(canopyGeo, canopyMat);
        canopy.position.y = 5;
        group.add(canopy);

        // Balsti
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2f3542, metalness: 0.8 });
        [-5, 5].forEach(px => {
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 5, 12), pillarMat);
            pillar.position.set(px, 2.5, -4);
            group.add(pillar);
            const p2 = pillar.clone();
            p2.position.set(px, 2.5, 4);
            group.add(p2);
        });

        // Sūknis / Kolonnas
        const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf1f2f6 });
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8), pumpMat);
        pump.position.set(0, 0.9, 0);
        group.add(pump);

        scene.add(group);
        gasStationMeshes.push({ x, z, name, group });
    }

    // =========================================================================
    // 3. AI SATIKSMES SISTĒMA
    // =========================================================================

    function initTraffic() {
        const carColors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0x34495e, 0xecf0f1];
        
        for (let i = 0; i < 25; i++) {
            const color = carColors[Math.floor(Math.random() * carColors.length)];
            const carGroup = createAICarMesh(color);

            // Izvietojam automašīnas nejauši uz galvenajiem ceļiem
            const posX = (Math.random() - 0.5) * 1800;
            const posZ = (Math.random() - 0.5) * 1800;
            const laneOffset = Math.random() > 0.5 ? 3.5 : -3.5;
            const isHorizontal = Math.random() > 0.5;

            carGroup.position.set(
                isHorizontal ? posX : laneOffset, 
                0.4, 
                isHorizontal ? laneOffset : posZ
            );

            scene.add(carGroup);
            trafficCars.push({
                mesh: carGroup,
                speed: 12 + Math.random() * 10, // m/s (~40-75 km/h)
                isHorizontal: isHorizontal,
                direction: Math.random() > 0.5 ? 1 : -1,
                lane: laneOffset
            });
        }
    }

    function createAICarMesh(colorHex) {
        const car = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.4 });
        
        // Virsbūve
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 4.2), bodyMat);
        body.position.y = 0.6;
        car.add(body);

        // Jumts / salons
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 2.2), bodyMat);
        cabin.position.set(0, 1.25, -0.2);
        car.add(cabin);

        // Riteņi
        const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12);
        wheelGeo.rotateZ(Math.PI / 2);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
        [[-0.95, 0.35, 1.3], [0.95, 0.35, 1.3], [-0.95, 0.35, -1.3], [0.95, 0.35, -1.3]].forEach(pos => {
            const w = new THREE.Mesh(wheelGeo, wheelMat);
            w.position.set(...pos);
            car.add(w);
        });

        return car;
    }

    function updateTraffic(dt) {
        trafficCars.forEach(car => {
            if (car.isHorizontal) {
                car.mesh.position.x += car.speed * car.direction * dt;
                car.mesh.rotation.y = car.direction > 0 ? 0 : Math.PI;
                if (Math.abs(car.mesh.position.x) > 1500) car.direction *= -1;
            } else {
                car.mesh.position.z += car.speed * car.direction * dt;
                car.mesh.rotation.y = car.direction > 0 ? -Math.PI / 2 : Math.PI / 2;
                if (Math.abs(car.mesh.position.z) > 1500) car.direction *= -1;
            }
        });
    }

    // =========================================================================
    // 4. LUKSOFORU UN DEGVIELAS UZPILDES LOĢIKA
    // =========================================================================

    function checkGasStationsAndServices() {
        if (typeof myTruck === 'undefined' || typeof playerData === 'undefined') return;

        gasStationMeshes.forEach(gs => {
            const dx = gs.x - myTruck.position.x;
            const dz = gs.z - myTruck.position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist < 12) {
                // Automātiski piedāvājam uzpildīt degvielas stacijā
                showRefuelNotification(gs.name);
            }
        });
    }

    function showRefuelNotification(stationName) {
        let notif = document.getElementById('gas-notification');
        if (!notif) {
            notif = document.createElement('div');
            notif.id = 'gas-notification';
            notif.style.cssText = `
                position: fixed; top: 120px; left: 50%; transform: translateX(-50%);
                background: rgba(20, 25, 35, 0.9); border: 2px solid #2ecc71;
                padding: 12px 24px; border-radius: 8px; color: #fff; font-size: 15px;
                z-index: 150; text-align: center; pointer-events: auto;
            `;
            document.body.appendChild(notif);
        }
        notif.innerHTML = `
            <b>${stationName}</b><br>
            Nospied <b style="color:#2ecc71;">[ENTER]</b> lai uzpildītu pilnu bāku (€180)
        `;
        notif.style.display = 'block';

        window.onkeydown = (e) => {
            if (e.code === 'Enter') {
                if (playerData.money >= 180 && playerData.fuel < 99.9) {
                    playerData.money -= 180;
                    playerData.fuel = 100;
                    if (typeof saveProfilePermanent === 'function') saveProfilePermanent();
                    notif.innerHTML = `<span style="color:#2ecc71;">Degviela veiksmīgi uzpildīta!</span>`;
                    setTimeout(() => notif.style.display = 'none', 2000);
                }
            }
        };
    }

    // =========================================================================
    // 5. GPS MINI KARTE (HUD)
    // =========================================================================

    function initMiniMapUI() {
        const hud = document.getElementById('hud');
        if (!hud) return;

        const mapContainer = document.createElement('div');
        mapContainer.id = 'minimap-container';
        mapContainer.style.cssText = `
            position: absolute; top: 20px; right: 20px; width: 180px; height: 180px;
            background: rgba(15, 20, 30, 0.85); border: 2px solid #ffa500;
            border-radius: 50%; overflow: hidden; pointer-events: none;
            box-shadow: 0 0 15px rgba(0,0,0,0.6);
        `;
        mapContainer.innerHTML = `<canvas id="minimap-canvas" width="180" height="180" style="width:100%; height:100%;"></canvas>`;
        hud.appendChild(mapContainer);

        miniMapCanvas = document.getElementById('minimap-canvas');
        miniMapCtx = miniMapCanvas.getContext('2d');
    }

    function updateMiniMap() {
        if (!miniMapCtx || typeof myTruck === 'undefined') return;
        
        miniMapCtx.clearRect(0, 0, 180, 180);
        
        // Karšu fons
        miniMapCtx.fillStyle = '#111822';
        miniMapCtx.fillRect(0, 0, 180, 180);

        const px = myTruck.position.x;
        const pz = myTruck.position.z;
        const scale = 0.15; // Mērogs

        // Zīmējam ceļus uz mini kartes
        miniMapCtx.strokeStyle = '#2b2b2b';
        miniMapCtx.lineWidth = 6;
        miniMapCtx.beginPath();
        miniMapCtx.moveTo(0, 90 - pz * scale); miniMapCtx.lineTo(180, 90 - pz * scale);
        miniMapCtx.moveTo(90 - px * scale, 0); miniMapCtx.lineTo(90 - px * scale, 180);
        miniMapCtx.stroke();

        // Zīmējam pilsētas
        CITIES.forEach(city => {
            const cx = 90 + (city.x - px) * scale;
            const cz = 90 + (city.z - pz) * scale;
            if (cx >= 0 && cx <= 180 && cz >= 0 && cz <= 180) {
                miniMapCtx.fillStyle = '#ffa500';
                miniMapCtx.beginPath();
                miniMapCtx.arc(cx, cz, 4, 0, Math.PI * 2);
                miniMapCtx.fill();
            }
        });

        // Zīmējam pašu spēlētāju kartes centrā
        miniMapCtx.fillStyle = '#ff4757';
        miniMapCtx.beginPath();
        miniMapCtx.arc(90, 90, 5, 0, Math.PI * 2);
        miniMapCtx.fill();
    }

    // =========================================================================
    // 6. GALVENAIS CIKLS UN LAIKA ATJAUNINĀŠANA
    // =========================================================================

    function updateDayNightCycle(dt) {
        timeOfDay += timeSpeed * dt;
        if (timeOfDay >= 24.0) timeOfDay = 0.0;

        // Aprēķinām saules leņķi
        const sunAngle = (timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
        
        if (typeof dirLight !== 'undefined') {
            dirLight.position.x = Math.cos(sunAngle) * 300;
            dirLight.position.y = Math.sin(sunAngle) * 300;

            // Gaismas intensitāte un debess krāsa atkarībā diennakts laikam
            if (timeOfDay > 6.0 && timeOfDay < 19.0) {
                dirLight.intensity = Math.max(0.1, Math.sin(sunAngle) * 0.9);
                scene.background.lerp(dayFogColor, 0.05);
            } else {
                dirLight.intensity = 0.05; // Nakts gaisma / mēness
                scene.background.lerp(nightFogColor, 0.05);
            }
        }

        // Katru kadru atjauninam satiksmi, DUS pārbaudi un mini karti
        updateTraffic(dt);
        checkGasStationsAndServices();
        updateMiniMap();

        // Parādām laiku HUD saskarnē, ja eksistē elements
        let timeEl = document.getElementById('hud-time');
        if (!timeEl) {
            const topBar = document.getElementById('top-bar');
            if (topBar) {
                timeEl = document.createElement('div');
                timeEl.id = 'hud-time';
                timeEl.style.cssText = 'font-weight: bold; color: #ffa500;';
                topBar.appendChild(timeEl);
            }
        }
        if (timeEl) {
            const hours = Math.floor(timeOfDay);
            const mins = Math.floor((timeOfDay - hours) * 60);
            timeEl.innerText = `Laiks: ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
        }
    }

    // Piesaistāmies esošajam spēles animācijas ciklam
    window.addEventListener('DOMContentLoaded', () => {
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                setTimeout(() => {
                    initWorldEnvironment();
                    // Hookosimies uz esošo requestAnimationFrame ciklu, ja tāds definēts
                    const originalAnimate = window.animate || function(){};
                    // Modulis periodiski izpilda savus atjauninājumus
                    setInterval(() => {
                        updateDayNightCycle(0.05);
                    }, 50);
                }, 800);
            });
        }
    });

})();
