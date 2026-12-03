/**
 * EURO TRUCK SIMULATOR 3 - 1. MODULIS: GARAŽA, AUTOSALONS UN TŪNINGS
 * Funkcionalitāte:
 * - Kravas automašīnu katalogs (Scania, Volvo, MAN, Mercedes-Benz, DAF)
 * - Dzinēju, pārnesumkārbu, šasiju un krāsojuma konfigurators
 * - Tieša fizikas parametru (jauda, griezes moments, degvielas patēriņš, bākas tilpums) ietekme
 * - 3D modeļa vizuālā pārbūve reāllaikā (krāsa, bākugunis, spoileris, hroma detaļas)
 * - Pilna datu saglabāšana un ielāde no Firebase Realtime Database
 */

(function () {
    'use strict';

    // =========================================================================
    // 1. KATALOGI UN TEHNISKĀS SPECIFIKĀCIJAS
    // =========================================================================

    const TRUCK_CATALOG = {
        scania_s730: {
            id: 'scania_s730',
            brand: 'Scania',
            model: 'S730 V8 Highline',
            price: 185000,
            unlockLevel: 1,
            tankCapacity: 1400, // litri
            baseWeight: 8600,   // kg
            defaultEngine: 'eng_scania_730',
            defaultTrans: 'tr_opticruise_12',
            defaultColor: '#d9381e',
            dimensions: { cabWidth: 2.55, cabHeight: 2.85, cabLength: 2.75 },
            description: 'Leģendārais V8 vilcējs ar izcilu vilkmi smagām kravām un augstu komfortu.'
        },
        volvo_fh16: {
            id: 'volvo_fh16',
            brand: 'Volvo',
            model: 'FH16 750 Globetrotter XL',
            price: 198000,
            unlockLevel: 2,
            tankCapacity: 1480,
            baseWeight: 8800,
            defaultEngine: 'eng_volvo_750',
            defaultTrans: 'tr_ishift_12',
            defaultColor: '#1e5aa8',
            dimensions: { cabWidth: 2.52, cabHeight: 2.90, cabLength: 2.70 },
            description: 'Viens no jaudīgākajiem sērijveida vilcējiem Eiropā ar D16K dzinēju.'
        },
        mercedes_actros: {
            id: 'mercedes_actros',
            brand: 'Mercedes-Benz',
            model: 'New Actros GigaSpace',
            price: 168000,
            unlockLevel: 1,
            tankCapacity: 1300,
            baseWeight: 8450,
            defaultEngine: 'eng_mb_625',
            defaultTrans: 'tr_powershift_12',
            defaultColor: '#2c3e50',
            dimensions: { cabWidth: 2.50, cabHeight: 2.82, cabLength: 2.65 },
            description: 'Vācu inženierija ar zemu degvielas patēriņu un aerodinamisku kabīni.'
        },
        man_tgx: {
            id: 'man_tgx',
            brand: 'MAN',
            model: 'TGX 18.640 GX Individual',
            price: 174000,
            unlockLevel: 2,
            tankCapacity: 1360,
            baseWeight: 8500,
            defaultEngine: 'eng_man_640',
            defaultTrans: 'tr_tipmatic_12',
            defaultColor: '#c0392b',
            dimensions: { cabWidth: 2.50, cabHeight: 2.80, cabLength: 2.68 },
            description: 'Izturīgs tālsatiksmes vilcējs ar sabalansētu šasiju un augstu uzticamību.'
        },
        daf_xg_plus: {
            id: 'daf_xg_plus',
            brand: 'DAF',
            model: 'XG+ 530 FT',
            price: 155000,
            unlockLevel: 1,
            tankCapacity: 1435,
            baseWeight: 8300,
            defaultEngine: 'eng_daf_530',
            defaultTrans: 'tr_traxon_12',
            defaultColor: '#e67e22',
            dimensions: { cabWidth: 2.55, cabHeight: 2.92, cabLength: 2.85 },
            description: 'Jaunās paaudzes pagarinātā kabīne ar maksimālu ekonomiju.'
        }
    };

    const ENGINE_CATALOG = {
        eng_daf_530: {
            id: 'eng_daf_530',
            name: 'PACCAR MX-13 530',
            hp: 530,
            torque: 2600, // Nm
            fuelRate: 0.095,
            accelFactor: 5.8,
            maxSpeedKmh: 95,
            price: 14000
        },
        eng_mb_625: {
            id: 'eng_mb_625',
            name: 'OM 473 Euro VI 625',
            hp: 625,
            torque: 3000,
            fuelRate: 0.112,
            accelFactor: 6.6,
            maxSpeedKmh: 102,
            price: 19500
        },
        eng_man_640: {
            id: 'eng_man_640',
            name: 'D3876 LF11 640',
            hp: 640,
            torque: 3000,
            fuelRate: 0.115,
            accelFactor: 6.8,
            maxSpeedKmh: 104,
            price: 21000
        },
        eng_scania_730: {
            id: 'eng_scania_730',
            name: 'DC16 108 V8 730',
            hp: 730,
            torque: 3500,
            fuelRate: 0.135,
            accelFactor: 7.7,
            maxSpeedKmh: 112,
            price: 28000
        },
        eng_volvo_750: {
            id: 'eng_volvo_750',
            name: 'D16K750 Euro 6',
            hp: 750,
            torque: 3550,
            fuelRate: 0.140,
            accelFactor: 8.0,
            maxSpeedKmh: 115,
            price: 31000
        },
        eng_chip_stage2: {
            id: 'eng_chip_stage2',
            name: 'Custom V8 Twin-Turbo 920 HP (Sport)',
            hp: 920,
            torque: 4200,
            fuelRate: 0.175,
            accelFactor: 9.8,
            maxSpeedKmh: 132,
            price: 52000
        }
    };

    const TRANSMISSION_CATALOG = {
        tr_traxon_12: {
            id: 'tr_traxon_12',
            name: 'ZF TraXon 12-pakāpju (Eco)',
            gears: 12,
            diffRatio: 2.64,
            shiftSpeed: 1.0,
            price: 8500
        },
        tr_powershift_12: {
            id: 'tr_powershift_12',
            name: 'Mercedes PowerShift 3 (12-pak.)',
            gears: 12,
            diffRatio: 2.73,
            shiftSpeed: 1.05,
            price: 9800
        },
        tr_tipmatic_12: {
            id: 'tr_tipmatic_12',
            name: 'MAN TipMatic 12+2 DD',
            gears: 12,
            diffRatio: 2.85,
            shiftSpeed: 1.08,
            price: 10500
        },
        tr_opticruise_12: {
            id: 'tr_opticruise_12',
            name: 'Scania Opticruise GRS905R',
            gears: 12,
            diffRatio: 3.08,
            shiftSpeed: 1.15,
            price: 12500
        },
        tr_ishift_12: {
            id: 'tr_ishift_12',
            name: 'Volvo I-Shift ATO3512F + Crawler',
            gears: 14,
            diffRatio: 3.40,
            shiftSpeed: 1.22,
            price: 15000
        }
    };

    const PAINT_CATALOG = [
        { name: 'Uguns Sarkanā', hex: '#d9381e', price: 1200 },
        { name: 'Skandināvijas Zilā', hex: '#1e5aa8', price: 1200 },
        { name: 'Obsidiāna Melnā', hex: '#141414', price: 1800 },
        { name: 'Alpu Baltā', hex: '#f1f2f6', price: 1000 },
        { name: 'Smaragda Zaļā', hex: '#1b6b3a', price: 1500 },
        { name: 'Zelta Metālika', hex: '#d4af37', price: 3500 },
        { name: 'Nardo Pelēkā', hex: '#57606f', price: 2200 },
        { name: 'Neona Oranžā', hex: '#ff6b00', price: 2500 }
    ];

    const TUNING_ACCESSORIES = {
        roofSpoiler: { name: 'Aerodinamiskais jumta spoileris', price: 3200 },
        sunVisor: { name: 'Saulessargs ar LED gaismām', price: 1800 },
        beacons: { name: 'Oranžās brīdinājuma bākugunis', price: 2400 },
        bullbar: { name: 'Priekšējais hroma aizsargstienis', price: 4500 },
        sideSkirts: { name: 'Sānu aerodinamiskie paneļi', price: 2900 }
    };

    // =========================================================================
    // 2. SPĒLĒTĀJA GARAŽAS STĀVOKLIS UN FIREBASE SINHRONIZĀCIJA
    // =========================================================================

    let garageState = {
        activeTruckId: 'scania_s730',
        ownedTrucks: {
            scania_s730: {
                truckId: 'scania_s730',
                engineId: 'eng_scania_730',
                transId: 'tr_opticruise_12',
                color: '#d9381e',
                trailerColor: '#eeeeee',
                accessories: {
                    roofSpoiler: true,
                    sunVisor: false,
                    beacons: false,
                    bullbar: false,
                    sideSkirts: false
                },
                condition: 100
            }
        }
    };

    // Eksportējam globālos parametrus, lai pamatspēles fizika varētu tos izmantot
    window.ETS3_ActiveSpecs = {
        hp: 730,
        torque: 3500,
        accelFactor: 7.7,
        maxSpeedMs: 31.1,
        fuelRate: 0.135,
        gears: 12,
        diffRatio: 3.08,
        tankCapacity: 1400
    };

    function getSafePlayerKey() {
        if (typeof playerData !== 'undefined' && playerData.name) {
            return playerData.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
        }
        return 'guest_driver';
    }

    async function loadGarageFromFirebase() {
        if (typeof db === 'undefined') return;
        const safeKey = getSafePlayerKey();
        try {
            const snap = await db.ref('ets3/garages/' + safeKey).once('value');
            if (snap.exists()) {
                const loaded = snap.val();
                if (loaded.ownedTrucks && loaded.activeTruckId) {
                    garageState = loaded;
                }
            } else {
                await saveGarageToFirebase();
            }
            applyTruckConfigurationToGame();
        } catch (err) {
            console.error('[ETS3 Garage] Kļūda ielādējot garažu:', err);
        }
    }

    async function saveGarageToFirebase() {
        if (typeof db === 'undefined') return;
        const safeKey = getSafePlayerKey();
        try {
            await db.ref('ets3/garages/' + safeKey).set(garageState);
            if (typeof saveProfilePermanent === 'function') {
                saveProfilePermanent();
            }
        } catch (err) {
            console.error('[ETS3 Garage] Kļūda saglabājot garažu:', err);
        }
    }

    // =========================================================================
    // 3. 3D VIZUĀLĀ PĀRBŪVE UN FIZIKAS PIELĀGOŠANA
    // =========================================================================

    function applyTruckConfigurationToGame() {
        const config = garageState.ownedTrucks[garageState.activeTruckId];
        if (!config) return;

        const truckInfo = TRUCK_CATALOG[config.truckId];
        const engineInfo = ENGINE_CATALOG[config.engineId] || ENGINE_CATALOG[truckInfo.defaultEngine];
        const transInfo = TRANSMISSION_CATALOG[config.transId] || TRANSMISSION_CATALOG[truckInfo.defaultTrans];

        // Atjaunojam fizikas parametrus
        const ratioBonus = (transInfo.diffRatio - 2.6) * 1.4;
        window.ETS3_ActiveSpecs = {
            hp: engineInfo.hp,
            torque: engineInfo.torque,
            accelFactor: engineInfo.accelFactor + ratioBonus,
            maxSpeedMs: (engineInfo.maxSpeedKmh / 3.6),
            fuelRate: engineInfo.fuelRate,
            gears: transInfo.gears,
            diffRatio: transInfo.diffRatio,
            tankCapacity: truckInfo.tankCapacity
        };

        // Ja eksistē 3D kravas auto objekts, pārbūvējam to
        if (typeof myTruck !== 'undefined' && typeof THREE !== 'undefined') {
            rebuild3DTruckModel(myTruck, truckInfo, config);
        }

        // Sinhronizējam krāsu ar tiešsaistes spēlētāja datiem
        if (typeof playerData !== 'undefined') {
            playerData.truckModel = truckInfo.brand + ' ' + truckInfo.model;
            playerData.truckColor = config.color;
        }
    }

    function rebuild3DTruckModel(truckGroup, truckInfo, config) {
        // Notīrām vecos elementus
        while (truckGroup.children.length > 0) {
            truckGroup.remove(truckGroup.children[0]);
        }

        const cabColorHex = new THREE.Color(config.color);
        const trailerColorHex = new THREE.Color(config.trailerColor || '#eeeeee');
        const dim = truckInfo.dimensions;

        // 1. Šasija
        const chassis = new THREE.Mesh(
            new THREE.BoxGeometry(2.35, 0.55, 7.6),
            new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.7 })
        );
        chassis.position.set(0, 0.8, 0);
        truckGroup.add(chassis);

        // 2. Degvielas bākas
        const tankGeo = new THREE.CylinderGeometry(0.38, 0.38, 2.2, 16);
        tankGeo.rotateX(Math.PI / 2);
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, metalness: 0.8, roughness: 0.2 });
        const leftTank = new THREE.Mesh(tankGeo, tankMat);
        leftTank.position.set(-1.1, 0.75, 0.2);
        const rightTank = new THREE.Mesh(tankGeo, tankMat);
        rightTank.position.set(1.1, 0.75, 0.2);
        truckGroup.add(leftTank, rightTank);

        // 3. Kabīne
        const cabMat = new THREE.MeshStandardMaterial({
            color: cabColorHex,
            metalness: 0.35,
            roughness: 0.3
        });
        const cab = new THREE.Mesh(
            new THREE.BoxGeometry(dim.cabWidth, dim.cabHeight, dim.cabLength),
            cabMat
        );
        cab.position.set(0, 0.9 + dim.cabHeight / 2, -2.0);
        truckGroup.add(cab);

        // 4. Vējstikls un sānu logi
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x0d1b2a,
            metalness: 0.9,
            roughness: 0.1
        });
        const frontGlass = new THREE.Mesh(
            new THREE.BoxGeometry(dim.cabWidth - 0.2, 1.05, 0.1),
            glassMat
        );
        frontGlass.position.set(0, 2.55, -2.0 - dim.cabLength / 2 - 0.02);
        truckGroup.add(frontGlass);

        // 5. Radiatoru reste (atšķirīga pēc zīmola)
        const grilleColor = truckInfo.brand === 'Scania' ? 0x111111 : 0x2f3640;
        const grille = new THREE.Mesh(
            new THREE.BoxGeometry(dim.cabWidth - 0.4, 1.2, 0.12),
            new THREE.MeshStandardMaterial({ color: grilleColor })
        );
        grille.position.set(0, 1.45, -2.0 - dim.cabLength / 2 - 0.03);
        truckGroup.add(grille);

        // 6. Priekšējie lukturi
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
        const leftLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), lightMat);
        leftLight.position.set(-0.95, 1.05, -2.0 - dim.cabLength / 2 - 0.04);
        const rightLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), lightMat);
        rightLight.position.set(0.95, 1.05, -2.0 - dim.cabLength / 2 - 0.04);
        truckGroup.add(leftLight, rightLight);

        // 7. Tūninga aksesuāri
        const acc = config.accessories || {};

        if (acc.roofSpoiler) {
            const spoiler = new THREE.Mesh(
                new THREE.BoxGeometry(dim.cabWidth - 0.1, 0.55, 1.4),
                cabMat
            );
            spoiler.position.set(0, 0.9 + dim.cabHeight + 0.25, -1.5);
            spoiler.rotation.x = -0.15;
            truckGroup.add(spoiler);
        }

        if (acc.sunVisor) {
            const visor = new THREE.Mesh(
                new THREE.BoxGeometry(dim.cabWidth + 0.06, 0.25, 0.35),
                new THREE.MeshStandardMaterial({ color: 0x111111 })
            );
            visor.position.set(0, 3.15, -2.0 - dim.cabLength / 2 - 0.12);
            truckGroup.add(visor);
        }

        if (acc.beacons) {
            const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff9f1a });
            const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), beaconMat);
            b1.position.set(-0.85, 0.9 + dim.cabHeight + 0.12, -2.5);
            const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), beaconMat);
            b2.position.set(0.85, 0.9 + dim.cabHeight + 0.12, -2.5);
            truckGroup.add(b1, b2);
        }

        if (acc.bullbar) {
            const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe0e0e0, metalness: 0.95, roughness: 0.1 });
            const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 0.25), chromeMat);
            bar.position.set(0, 1.15, -2.0 - dim.cabLength / 2 - 0.2);
            truckGroup.add(bar);
        }

        if (acc.sideSkirts) {
            const skirtGeo = new THREE.BoxGeometry(0.1, 0.55, 2.8);
            const leftSkirt = new THREE.Mesh(skirtGeo, cabMat);
            leftSkirt.position.set(-1.22, 0.75, 0.2);
            const rightSkirt = new THREE.Mesh(skirtGeo, cabMat);
            rightSkirt.position.set(1.22, 0.75, 0.2);
            truckGroup.add(leftSkirt, rightSkirt);
        }

        // 8. Puspiekabe
        const trailer = new THREE.Mesh(
            new THREE.BoxGeometry(2.55, 2.95, 10.6),
            new THREE.MeshStandardMaterial({ color: trailerColorHex, roughness: 0.5 })
        );
        trailer.position.set(0, 2.55, 4.8);
        truckGroup.add(trailer);

        // 9. Riteņi
        const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.42, 18);
        wheelGeo.rotateZ(Math.PI / 2);
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.85 });

        const wheelPositions = [
            [-1.2, 0.56, -2.4], [1.2, 0.56, -2.4],
            [-1.2, 0.56, 1.4],  [1.2, 0.56, 1.4],
            [-1.2, 0.56, 7.4],  [1.2, 0.56, 7.4],
            [-1.2, 0.56, 8.7],  [1.2, 0.56, 8.7]
        ];
        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeo, tireMat);
            wheel.position.set(...pos);
            truckGroup.add(wheel);
        });
    }

    // =========================================================================
    // 4. LIETOTĀJA SASKARNE (GARAŽAS UN TŪNINGA MODĀLAIS LOGS)
    // =========================================================================

    function injectGarageUI() {
        const style = document.createElement('style');
        style.textContent = `
            #garage-open-btn {
                background: #e67e22; color: #fff; border: none; padding: 6px 14px;
                border-radius: 5px; font-weight: bold; cursor: pointer; width: auto; margin: 0 10px;
            }
            #garage-open-btn:hover { background: #f39c12; }
            #garage-modal {
                position: fixed; inset: 0; background: rgba(8, 11, 18, 0.94);
                z-index: 200; display: none; flex-direction: column; padding: 25px;
                color: #fff; overflow-y: auto;
            }
            .garage-header {
                display: flex; justify-content: space-between; align-items: center;
                border-bottom: 2px solid #ffa500; padding-bottom: 12px; margin-bottom: 20px;
            }
            .garage-tabs { display: flex; gap: 10px; margin-bottom: 20px; }
            .g-tab {
                background: #1c2331; color: #ccc; border: 1px solid #333;
                padding: 10px 20px; border-radius: 6px; cursor: pointer; width: auto;
            }
            .g-tab.active { background: #ffa500; color: #000; font-weight: bold; border-color: #ffa500; }
            .garage-grid {
                display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px;
            }
            .g-card {
                background: #161d2b; border: 1px solid #2c3a52; border-radius: 8px;
                padding: 16px; display: flex; flex-direction: column; justify-content: space-between;
            }
            .g-card.selected { border-color: #2ecc71; box-shadow: 0 0 12px rgba(46, 204, 113, 0.25); }
            .g-card h4 { color: #ffa500; font-size: 17px; margin-bottom: 6px; }
            .g-specs { font-size: 13px; color: #bdc3c7; line-height: 1.5; margin: 8px 0; }
            .color-swatch-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; }
            .color-swatch {
                width: 48px; height: 48px; border-radius: 8px; cursor: pointer;
                border: 2px solid #fff; display: flex; align-items: flex-end; justify-content: center;
            }
            .garage-status-bar {
                background: #111622; padding: 12px 18px; border-radius: 8px;
                border: 1px solid #333; margin-bottom: 16px; display: flex; gap: 25px; font-size: 14px;
            }
        `;
        document.head.appendChild(style);

        // Pievienojam pogu augšējā joslā
        const topBar = document.getElementById('top-bar');
        if (topBar) {
            const btn = document.createElement('button');
            btn.id = 'garage-open-btn';
            btn.innerText = '[G] Garaža un Serviss';
            btn.onclick = toggleGarageModal;
            topBar.insertBefore(btn, topBar.lastElementChild);
        }

        // Izveidojam modālo logu
        const modal = document.createElement('div');
        modal.id = 'garage-modal';
        modal.innerHTML = `
            <div class="garage-header">
                <div>
                    <h2 style="color:#ffa500;">KRAVAS AUTO GARAŽA UN TŪNINGA DARBNĪCA</h2>
                    <span style="font-size:13px; color:#aaa;">Visas izmaiņas automātiski saglabājas mākoņdatubāzē</span>
                </div>
                <div style="display:flex; align-items:center; gap:20px;">
                    <div style="font-size:18px; font-weight:bold;">Bilance: <span id="g-money" style="color:#2ecc71;">€0</span></div>
                    <button id="garage-close-btn" style="background:#c0392b; color:#fff; width:auto; padding:8px 18px;">Aizvērt [ESC]</button>
                </div>
            </div>

            <div class="garage-status-bar" id="g-active-summary"></div>

            <div class="garage-tabs">
                <button class="g-tab active" data-tab="dealership">Autosalons un Autoparks</button>
                <button class="g-tab" data-tab="engines">Dzinēji</button>
                <button class="g-tab" data-tab="transmissions">Pārnesumkārbas</button>
                <button class="g-tab" data-tab="paint">Krāsošana</button>
                <button class="g-tab" data-tab="accessories">Vizuālais Tūnings</button>
            </div>

            <div id="garage-content" class="garage-grid"></div>
        `;
        document.body.appendChild(modal);

        document.getElementById('garage-close-btn').onclick = toggleGarageModal;
        modal.querySelectorAll('.g-tab').forEach(tab => {
            tab.onclick = () => {
                modal.querySelectorAll('.g-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                renderGarageTab(tab.dataset.tab);
            };
        });

        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyG' && document.activeElement.tagName !== 'INPUT') {
                toggleGarageModal();
            } else if (e.code === 'Escape' && modal.style.display === 'flex') {
                toggleGarageModal();
            }
        });
    }

    function toggleGarageModal() {
        const modal = document.getElementById('garage-modal');
        if (!modal) return;
        const isOpen = modal.style.display === 'flex';
        modal.style.display = isOpen ? 'none' : 'flex';
        if (!isOpen) {
            updateGarageHeaderStats();
            const activeTab = modal.querySelector('.g-tab.active')?.dataset.tab || 'dealership';
            renderGarageTab(activeTab);
        }
    }

    function updateGarageHeaderStats() {
        const money = typeof playerData !== 'undefined' ? Math.round(playerData.money) : 0;
        const el = document.getElementById('g-money');
        if (el) el.innerText = '€' + money.toLocaleString();

        const config = garageState.ownedTrucks[garageState.activeTruckId];
        const truck = TRUCK_CATALOG[config.truckId];
        const eng = ENGINE_CATALOG[config.engineId];
        const tr = TRANSMISSION_CATALOG[config.transId];

        const summary = document.getElementById('g-active-summary');
        if (summary) {
            summary.innerHTML = `
                <div><b>Aktīvais vilcējs:</b> ${truck.brand} ${truck.model}</div>
                <div><b>Dzinējs:</b> ${eng.name} (${eng.hp} ZS / ${eng.torque} Nm)</div>
                <div><b>Ātrumkārba:</b> ${tr.name}</div>
                <div><b>Bākas tilpums:</b> ${truck.tankCapacity} L</div>
            `;
        }
    }

    function renderGarageTab(tabName) {
        const container = document.getElementById('garage-content');
        container.innerHTML = '';
        const currentConfig = garageState.ownedTrucks[garageState.activeTruckId];
        const playerMoney = typeof playerData !== 'undefined' ? playerData.money : 0;
        const playerLevel = typeof playerData !== 'undefined' ? playerData.level : 1;

        if (tabName === 'dealership') {
            Object.values(TRUCK_CATALOG).forEach(truck => {
                const isOwned = Boolean(garageState.ownedTrucks[truck.id]);
                const isActive = garageState.activeTruckId === truck.id;
                const locked = playerLevel < truck.unlockLevel && !isOwned;

                const card = document.createElement('div');
                card.className = 'g-card' + (isActive ? ' selected' : '');
                card.innerHTML = `
                    <div>
                        <h4>${truck.brand} ${truck.model}</h4>
                        <div class="g-specs">
                            ${truck.description}<br><br>
                            • Bāka: <b>${truck.tankCapacity} L</b> | Masa: <b>${truck.baseWeight} kg</b><br>
                            • Nepieciešamais līmenis: <b>Lvl ${truck.unlockLevel}</b>
                        </div>
                    </div>
                    <div>
                        <button ${locked || isActive ? 'disabled' : ''}>
                            ${isActive ? 'Šobrīd izvēlēts' : (isOwned ? 'Pārsēsties šajā auto' : (locked ? `Bloķēts (Lvl ${truck.unlockLevel})` : `Pirkt (€${truck.price.toLocaleString()})`))}
                        </button>
                    </div>
                `;
                card.querySelector('button').onclick = async () => {
                    if (isOwned) {
                        garageState.activeTruckId = truck.id;
                    } else if (playerMoney >= truck.price) {
                        playerData.money -= truck.price;
                        garageState.ownedTrucks[truck.id] = {
                            truckId: truck.id,
                            engineId: truck.defaultEngine,
                            transId: truck.defaultTrans,
                            color: truck.defaultColor,
                            trailerColor: '#eeeeee',
                            accessories: { roofSpoiler: true, sunVisor: false, beacons: false, bullbar: false, sideSkirts: false },
                            condition: 100
                        };
                        garageState.activeTruckId = truck.id;
                    } else {
                        alert('Nepietiek līdzekļu šīs kravas automašīnas iegādei!');
                        return;
                    }
                    applyTruckConfigurationToGame();
                    await saveGarageToFirebase();
                    updateGarageHeaderStats();
                    renderGarageTab('dealership');
                };
                container.appendChild(card);
            });
        }

        if (tabName === 'engines') {
            Object.values(ENGINE_CATALOG).forEach(eng => {
                const isInstalled = currentConfig.engineId === eng.id;
                const card = document.createElement('div');
                card.className = 'g-card' + (isInstalled ? ' selected' : '');
                card.innerHTML = `
                    <div>
                        <h4>${eng.name}</h4>
                        <div class="g-specs">
                            • Jauda: <b>${eng.hp} ZS</b><br>
                            • Griezes moments: <b>${eng.torque} Nm</b><br>
                            • Maks. ātrums: <b>${eng.maxSpeedKmh} km/h</b><br>
                            • Patēriņa koeficients: <b>${(eng.fuelRate * 100).toFixed(1)} L/100km</b>
                        </div>
                    </div>
                    <button ${isInstalled ? 'disabled' : ''}>
                        ${isInstalled ? 'Uzstādīts' : `Uzstādīt (€${eng.price.toLocaleString()})`}
                    </button>
                `;
                card.querySelector('button').onclick = async () => {
                    if (playerMoney < eng.price) {
                        alert('Nepietiek naudas dzinēja nomaiņai!');
                        return;
                    }
                    playerData.money -= eng.price;
                    currentConfig.engineId = eng.id;
                    applyTruckConfigurationToGame();
                    await saveGarageToFirebase();
                    updateGarageHeaderStats();
                    renderGarageTab('engines');
                };
                container.appendChild(card);
            });
        }

        if (tabName === 'transmissions') {
            Object.values(TRANSMISSION_CATALOG).forEach(tr => {
                const isInstalled = currentConfig.transId === tr.id;
                const card = document.createElement('div');
                card.className = 'g-card' + (isInstalled ? ' selected' : '');
                card.innerHTML = `
                    <div>
                        <h4>${tr.name}</h4>
                        <div class="g-specs">
                            • Pārnesumu skaits: <b>${tr.gears}</b><br>
                            • Diferenciāļa attiecība: <b>${tr.diffRatio}</b><br>
                            • Pārslēgšanās ātrums: <b>${Math.round(tr.shiftSpeed * 100)}%</b>
                        </div>
                    </div>
                    <button ${isInstalled ? 'disabled' : ''}>
                        ${isInstalled ? 'Uzstādīta' : `Uzstādīt (€${tr.price.toLocaleString()})`}
                    </button>
                `;
                card.querySelector('button').onclick = async () => {
                    if (playerMoney < tr.price) {
                        alert('Nepietiek naudas pārnesumkārbas nomaiņai!');
                        return;
                    }
                    playerData.money -= tr.price;
                    currentConfig.transId = tr.id;
                    applyTruckConfigurationToGame();
                    await saveGarageToFirebase();
                    updateGarageHeaderStats();
                    renderGarageTab('transmissions');
                };
                container.appendChild(card);
            });
        }

        if (tabName === 'paint') {
            const card = document.createElement('div');
            card.className = 'g-card';
            card.style.gridColumn = '1 / -1';
            card.innerHTML = `<h4>Kabīnes krāsojums</h4><div class="color-swatch-grid" id="cab-colors"></div>`;
            const grid = card.querySelector('#cab-colors');

            PAINT_CATALOG.forEach(p => {
                const btn = document.createElement('button');
                btn.style.background = p.hex;
                btn.style.color = p.hex === '#f1f2f6' ? '#000' : '#fff';
                btn.style.width = '180px';
                btn.style.border = currentConfig.color === p.hex ? '3px solid #2ecc71' : '1px solid #555';
                btn.innerText = `${p.name} (€${p.price})`;
                btn.onclick = async () => {
                    if (currentConfig.color === p.hex) return;
                    if (playerMoney < p.price) {
                        alert('Nepietiek naudas krāsošanai!');
                        return;
                    }
                    playerData.money -= p.price;
                    currentConfig.color = p.hex;
                    applyTruckConfigurationToGame();
                    await saveGarageToFirebase();
                    updateGarageHeaderStats();
                    renderGarageTab('paint');
                };
                grid.appendChild(btn);
            });
            container.appendChild(card);
        }

        if (tabName === 'accessories') {
            Object.entries(TUNING_ACCESSORIES).forEach(([key, item]) => {
                const installed = Boolean(currentConfig.accessories?.[key]);
                const card = document.createElement('div');
                card.className = 'g-card' + (installed ? ' selected' : '');
                card.innerHTML = `
                    <div>
                        <h4>${item.name}</h4>
                        <div class="g-specs">Statuss: <b>${installed ? 'Uzstādīts uz vilcēja' : 'Nav uzstādīts'}</b></div>
                    </div>
                    <button>
                        ${installed ? 'Noņemt detaļu (Bezmaksas)' : `Uzstādīt (€${item.price.toLocaleString()})`}
                    </button>
                `;
                card.querySelector('button').onclick = async () => {
                    if (!currentConfig.accessories) currentConfig.accessories = {};
                    if (installed) {
                        currentConfig.accessories[key] = false;
                    } else {
                        if (playerMoney < item.price) {
                            alert('Nepietiek naudas šai tūninga detaļai!');
                            return;
                        }
                        playerData.money -= item.price;
                        currentConfig.accessories[key] = true;
                    }
                    applyTruckConfigurationToGame();
                    await saveGarageToFirebase();
                    updateGarageHeaderStats();
                    renderGarageTab('accessories');
                };
                container.appendChild(card);
            });
        }
    }

    // =========================================================================
    // 5. INICIALIZĀCIJA PĒC SPĒLES PALAIŠANAS
    // =========================================================================

    window.addEventListener('DOMContentLoaded', () => {
        injectGarageUI();
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                setTimeout(loadGarageFromFirebase, 600);
            });
        }
    });

})();
