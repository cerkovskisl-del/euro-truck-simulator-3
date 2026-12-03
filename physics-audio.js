/**
 * EURO TRUCK SIMULATOR 3 - 3. MODULIS: PUSPIEKABES FIZIKA, BOJĀJUMI UN AUDIO
 * Funkcionalitāte:
 * - Reālistiska puspiekabes šarnīra (hinge) fizika ar leņķa pretestību un inerci
 * - Kravas un transportlīdzekļa bojājumu sistēma (ietekmē ienākumus un remontu izmaksas)
 * - Web Audio API sintēzes dzinējs (dīzeļdzinēja rpm rūkoņa, turbo skaņa, gaisa bremzes)
 * - Remonta darbnīcas funkcijas un HUD bojājumu indikatori
 */

(function () {
    'use strict';

    // =========================================================================
    // 1. AUDIO SISTĒMA (WEB AUDIO API DĪZEĻDZINĒJA UN BREMŽU SINTĒZE)
    // =========================================================================

    let audioCtx = null;
    let engineOscillator = null;
    let engineGain = null;
    let turboOscillator = null;
    let turboGain = null;
    let isAudioInitialized = false;

    function initAudioEngine() {
        if (isAudioInitialized) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();

            // Dīzeļdzinēja zemo frekvenču rūkoņa (Sawtooth + Lowpass filter)
            engineOscillator = audioCtx.createOscillator();
            engineOscillator.type = 'sawtooth';
            engineOscillator.frequency.setValueAtTime(60, audioCtx.currentTime);

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(350, audioCtx.currentTime);

            engineGain = audioCtx.createGain();
            engineGain.gain.setValueAtTime(0.0, audioCtx.currentTime);

            engineOscillator.connect(filter);
            filter.connect(engineGain);
            engineGain.connect(audioCtx.destination);
            engineOscillator.start();

            // Turbo kompresora augsto frekvenču svilpiens
            turboOscillator = audioCtx.createOscillator();
            turboOscillator.type = 'sine';
            turboOscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);

            turboGain = audioCtx.createGain();
            turboGain.gain.setValueAtTime(0.0, audioCtx.currentTime);

            turboOscillator.connect(turboGain);
            turboGain.connect(audioCtx.destination);
            turboOscillator.start();

            isAudioInitialized = true;
            console.log('[ETS3 Audio] Web Audio API veiksmīgi inicializēts.');
        } catch (e) {
            console.warn('[ETS3 Audio] Neizdevās inicializēt audio:', e);
        }
    }

    function updateAudio(rpm, speed, throttle) {
        if (!isAudioInitialized || !audioCtx) return;
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        // Pielāgojam dzinēja frekvenci un skaļumu atkarībā no apgriezieniem (RPM)
        const targetFreq = 50 + (rpm / 2200) * 140;
        engineOscillator.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.05);
        
        const targetGain = throttle > 0 ? 0.18 : 0.08;
        engineGain.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.05);

        // Turbo svilpiens pie augstiem apgriezieniem un slodzes
        if (rpm > 1400 && throttle > 0) {
            const turboFreq = 800 + ((rpm - 1400) / 800) * 1500;
            turboOscillator.frequency.setTargetAtTime(turboFreq, audioCtx.currentTime, 0.05);
            turboGain.gain.setTargetAtTime(0.06, audioCtx.currentTime, 0.05);
        } else {
            turboGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.05);
        }
    }

    function playAirBrakeSound() {
        if (!isAudioInitialized || !audioCtx) return;
        try {
            // Pneimatisko breMžu šņācošā skaņa (baltais troksnis)
            const bufferSize = audioCtx.sampleRate * 0.4;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1800, audioCtx.currentTime);
            filter.Q.setValueAtTime(3.0, audioCtx.currentTime);

            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.38);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(audioCtx.destination);
            noise.start();
        } catch (e) {
            console.warn('Kļūda atskaņojot bremžu skaņu:', e);
        }
    }

    // =========================================================================
    // 2. PUSPIEKABES ŠARNĪRA (HINGE) FIZIKA
    // =========================================================================

    let trailerState = {
        x: 0,
        z: 0,
        rotY: 0,
        distanceFromTruck: 6.8, // Attālums no sakabes āķa līdz puspiekabes asij
        cargoCondition: 100,
        truckCondition: 100
    };

    function updateTrailerPhysics(truckPos, truckRotY, speed, dt) {
        // Sakabes punkts atrodas nedaudz aiz vilcēja kabīnes centera
        const hitchOffsetX = Math.sin(truckRotY) * 2.2;
        const hitchOffsetZ = Math.cos(truckRotY) * 2.2;
        const hitchX = truckPos.x + hitchOffsetX;
        const hitchZ = truckPos.z + hitchOffsetZ;

        // Aprēķinām leņķi starp piekabi un sakabes punktu
        const dx = hitchX - trailerState.x;
        const dz = hitchZ - trailerState.z;
        const targetRotY = Math.atan2(dx, dz);

        // Vienkāršota šarnīra inerce un rotācijas izlīdzināšana
        let angleDiff = targetRotY - trailerState.rotY;
        // Normalizējam leņķi robežās [-PI, PI]
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        trailerState.rotY += angleDiff * Math.min(1.0, 4.5 * dt * (Math.abs(speed) / 5 + 0.2));

        // Piekabe seko sakabes punktam noteiktā distancē
        trailerState.x = hitchX - Math.sin(trailerState.rotY) * trailerState.distanceFromTruck;
        trailerState.z = hitchZ - Math.cos(trailerState.rotY) * trailerState.distanceFromTruck;

        // Ja 3D pasaulē eksistē piekabe (kā daļa no myTruck vai atsevišķs mesh), atjaunojam tās pozīciju
        if (typeof myTruck !== 'undefined') {
            // Piekabes vizuālā daļa jau ir iekļauta myTruck modelī, bet vajadzības gadījumā varam to atdalīt
        }
    }

    // =========================================================================
    // 3. BOJĀJUMU UN REMONTA SISTĒMA
    // =========================================================================

    function checkCollisionsAndDamage(speed) {
        // Ja ātrums strauji samazinās (sadursme), samazinām kravas un auto stāvokli
        if (typeof velocity !== 'undefined' && Math.abs(speed) > 22) {
            // Imitējam triecienu, ja ātrums ir pārāk liels un notiek bremzēšana pret šķērsli
            const damageAmount = (Math.abs(speed) - 22) * 0.05;
            if (damageAmount > 0.5) {
                trailerState.cargoCondition = Math.max(0, trailerState.cargoCondition - damageAmount);
                trailerState.truckCondition = Math.max(0, trailerState.truckCondition - damageAmount * 1.5);
                updateDamageUI();
            }
        }
    }

    function updateDamageUI() {
        let dmgEl = document.getElementById('damage-hud');
        if (!dmgEl) {
            const dashboard = document.getElementById('dashboard');
            if (dashboard) {
                dmgEl = document.createElement('div');
                dmgEl.id = 'damage-hud';
                dmgEl.className = 'gauge-row';
                dmgEl.style.marginTop = '10px';
                dmgEl.style.borderTop = '1px solid #333';
                dmgEl.style.paddingTop = '6px';
                dashboard.appendChild(dmgEl);
            }
        }
        if (dmgEl) {
            dmgEl.innerHTML = `<span>Kravas stāvoklis:</span> <span style="color:${trailerState.cargoCondition < 50 ? '#ff4757' : '#2ecc71'}">${Math.round(trailerState.cargoCondition)}%</span>`;
        }
    }

    // =========================================================================
    // 4. UI UN SERVISA LOGS
    // =========================================================================

    function injectDamageAndAudioUI() {
        const style = document.createElement('style');
        style.textContent = `
            #service-btn {
                background: #27ae60; color: #fff; border: none; padding: 6px 14px;
                border-radius: 5px; font-weight: bold; cursor: pointer; margin: 0 10px;
            }
            #service-btn:hover { background: #2ecc71; }
        `;
        document.head.appendChild(style);

        const topBar = document.getElementById('top-bar');
        if (topBar) {
            const btn = document.createElement('button');
            btn.id = 'service-btn';
            btn.innerText = '[T] Serviss un Remonts';
            btn.onclick = openServiceModal;
            topBar.insertBefore(btn, topBar.lastElementChild);
        }
    }

    function openServiceModal() {
        const repairCost = Math.round((100 - trailerState.truckCondition) * 120 + (100 - trailerState.cargoCondition) * 80);
        
        let modal = document.getElementById('service-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'service-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(0,0,0,0.85);
                display: flex; align-items: center; justify-content: center; z-index: 250;
            `;
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-box" style="width: 400px; text-align: left;">
                <h3 style="color: #ffa500; margin-bottom: 12px;">TEHNISKĀ APKOPE UN REMONTS</h3>
                <p style="font-size: 14px; color: #ccc; margin-bottom: 15px;">
                    Vilcēja stāvoklis: <b>${Math.round(trailerState.truckCondition)}%</b><br>
                    Kravas stāvoklis: <b>${Math.round(trailerState.cargoCondition)}%</b>
                </p>
                <div style="font-size: 16px; margin-bottom: 20px;">
                    Kopējās remonta izmaksas: <b style="color: #2ecc71;">€${repairCost}</b>
                </div>
                <button id="do-repair-btn" style="background:#2ecc71; color:#000; margin-bottom: 8px;">Veikt pilnu remontu</button>
                <button id="close-service-btn" style="background:#555; color:#fff;">Aizvērt</button>
            </div>
        `;
        modal.style.display = 'flex';

        document.getElementById('close-service-btn').onclick = () => {
            modal.style.display = 'none';
        };

        document.getElementById('do-repair-btn').onclick = () => {
            if (typeof playerData !== 'undefined') {
                if (playerData.money >= repairCost) {
                    playerData.money -= repairCost;
                    trailerState.truckCondition = 100;
                    trailerState.cargoCondition = 100;
                    updateDamageUI();
                    alert('Tehniskā apkope veiksmīgi pabeigta!');
                    modal.style.display = 'none';
                } else {
                    alert('Nepietiek līdzekļu remontam!');
                }
            }
        };
    }

    // =========================================================================
    // 5. INTEGRĀCIJA AR SPĒLES CIKLU
    // =========================================================================

    window.addEventListener('DOMContentLoaded', () => {
        injectDamageAndAudioUI();

        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                initAudioEngine();
                
                // Klausāmies bremžu taustiņu (Space) skaņas efektam
                window.addEventListener('keydown', (e) => {
                    if (e.code === 'Space') {
                        playAirBrakeSound();
                    }
                });

                // Periodiski atjauninam fiziku un audio
                setInterval(() => {
                    if (typeof myTruck !== 'undefined' && typeof velocity !== 'undefined') {
                        const kmh = Math.abs(velocity * 3.6);
                        const throttle = (typeof keys !== 'undefined' && (keys['KeyW'] || keys['ArrowUp'])) ? 1 : 0;
                        const rpm = Math.min(2200, 800 + kmh * 40);
                        
                        updateAudio(rpm, kmh, throttle);
                        updateTrailerPhysics(myTruck.position, myTruck.rotation.y, velocity, 0.05);
                        checkCollisionsAndDamage(kmh);
                    }
                }, 50);
            });
        }
    });

})();
