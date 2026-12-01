/**
 * scene3d.js
 * Visualisasi 3D Pabrik Kelapa Sawit (TBS ke CPO) bergaya GLB interaktif
 * menggunakan Three.js + fallback otomatis Canvas 2D Isometrik jika WebGL tidak aktif.
 */
(function () {
  class PalmOilPlant3D {
    constructor(canvasId, onSelectMachine) {
      this.canvas = document.getElementById(canvasId);
      this.onSelectMachine = onSelectMachine;
      this.selectedId = "M-06";
      this.machineStates = [];
      this.simParams = { arrival: 32, hours: 14, pressRpm: 100, running: true, speed: 3 };
      this.clockTime = 0;
      this.useWebGL = false;

      if (!this.canvas) return;

      if (window.THREE) {
        try {
          this.initThree();
          this.useWebGL = true;
        } catch (err) {
          console.warn("WebGL fallback ke 2D:", err);
          this.initFallback2D();
        }
      } else {
        this.initFallback2D();
      }
    }

    initThree() {
      const wrap = this.canvas.parentElement;
      const width = wrap.clientWidth || 720;
      const height = this.canvas.clientHeight || 440;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x091712);
      this.scene.fog = new THREE.FogExp2(0x091712, 0.015);

      this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camSpherical = { radius: 33, theta: 0.55, phi: 0.98 };
      this.desiredSpherical = { ...this.camSpherical };
      this.desiredTarget = this.camTarget.clone();
      this.updateCameraPosition();

      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Pencahayaan Industri
      const hemi = new THREE.HemisphereLight(0xb8e6c8, 0x0b1c15, 0.85);
      this.scene.add(hemi);

      const dirLight = new THREE.DirectionalLight(0xfff4dc, 1.15);
      dirLight.position.set(18, 28, 16);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      this.scene.add(dirLight);

      const rimLight = new THREE.PointLight(0xa7ef75, 0.7, 45);
      rimLight.position.set(-16, 10, -12);
      this.scene.add(rimLight);

      // Lantai Pabrik & Grid
      const floorGeo = new THREE.PlaneGeometry(56, 34);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x0d1e18, roughness: 0.85, metalness: 0.15 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.scene.add(floor);

      const grid = new THREE.GridHelper(54, 27, 0x264837, 0x162d22);
      grid.position.y = 0.02;
      this.scene.add(grid);

      // Bangun 8 Unit Mesin PKS + Tangki CPO
      this.machineMeshes = {};
      this.beacons = {};
      this.animatedParts = {};
      this.clickableObjects = [];

      this.buildPlantMachinery();
      this.buildFlowParticles();
      this.bindControls();

      window.addEventListener("resize", () => this.onResize());
      this.animate();
    }

    mat(color, metal = 0.65, rough = 0.35) {
      return new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
    }

    registerMachine(id, group, beaconMesh) {
      this.machineMeshes[id] = group;
      this.beacons[id] = beaconMesh;
      group.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.machineId = id;
          this.clickableObjects.push(child);
        }
      });
      this.scene.add(group);
    }

    createBeacon(x, y, z) {
      const geo = new THREE.SphereGeometry(0.28, 16, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xa7ef75,
        emissive: 0xa7ef75,
        emissiveIntensity: 0.9
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      return mesh;
    }

    buildPlantMachinery() {
      // M-01: Loading Ramp & Hopper TBS (x = -17)
      const g1 = new THREE.Group();
      const rampBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 4.4), this.mat(0x284737, 0.5, 0.5));
      rampBase.position.set(-17, 1.1, 0);
      rampBase.rotation.z = -0.22;
      g1.add(rampBase);

      // Tumpukan TBS dinamis di hopper
      const tbsMat = new THREE.MeshStandardMaterial({ color: 0x8a3b24, roughness: 0.85 });
      const tbsPile = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), tbsMat);
      tbsPile.position.set(-17, 2.5, 0);
      g1.add(tbsPile);
      this.animatedParts.tbsPile = tbsPile;

      const b1 = this.createBeacon(-17, 4.3, 0);
      g1.add(b1);
      this.registerMachine("M-01", g1, b1);

      // M-02: Horizontal Sterilizer / Rebusan Uap (x = -12)
      const g2 = new THREE.Group();
      const boilerBody = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 5.2, 24), this.mat(0x3a5f4d, 0.78, 0.28));
      boilerBody.rotation.z = Math.PI / 2;
      boilerBody.position.set(-12, 1.5, 0);
      g2.add(boilerBody);

      const doorRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.14, 12, 24), this.mat(0xa7ef75, 0.8, 0.2));
      doorRing.rotation.y = Math.PI / 2;
      doorRing.position.set(-9.4, 1.5, 0);
      g2.add(doorRing);

      // Partikel uap di atas sterilizer
      const steamGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Mesh(
          new THREE.SphereGeometry(0.32 + (i % 3) * 0.1, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xdff5e8, transparent: true, opacity: 0.35 })
        );
        s.position.set(-13 + i * 0.45, 3.0 + (i % 3) * 0.4, (i % 2 === 0 ? 0.3 : -0.3));
        steamGroup.add(s);
      }
      g2.add(steamGroup);
      this.animatedParts.steamGroup = steamGroup;

      const b2 = this.createBeacon(-12, 3.8, 0);
      g2.add(b2);
      this.registerMachine("M-02", g2, b2);

      // M-03: Hoisting Crane & Auto Feeder (x = -7.2)
      const g3 = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.2, 2.8), this.mat(0x274235, 0.6, 0.4));
      frame.position.set(-7.2, 2.1, 0);
      g3.add(frame);
      const b3 = this.createBeacon(-7.2, 4.7, 0);
      g3.add(b3);
      this.registerMachine("M-03", g3, b3);

      // M-04: Rotary Drum Thresher (x = -2.8)
      const g4 = new THREE.Group();
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 3.8, 16, 1, true), this.mat(0x4c7a62, 0.82, 0.25));
      drum.rotation.z = Math.PI / 2;
      drum.position.set(-2.8, 1.9, 0);
      g4.add(drum);
      this.animatedParts.thresherDrum = drum;

      const base4 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, 2.8), this.mat(0x1f362b, 0.5, 0.5));
      base4.position.set(-2.8, 0.35, 0);
      g4.add(base4);

      const b4 = this.createBeacon(-2.8, 4.0, 0);
      g4.add(b4);
      this.registerMachine("M-04", g4, b4);

      // M-05: Steam-Heated Digester (x = 1.8)
      const g5 = new THREE.Group();
      const digester = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.6, 20), this.mat(0x3b6650, 0.78, 0.3));
      digester.position.set(1.8, 2.2, 0);
      g5.add(digester);

      const motor5 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 14), this.mat(0xa7ef75, 0.7, 0.3));
      motor5.position.set(1.8, 4.3, 0);
      g5.add(motor5);
      this.animatedParts.digesterMotor = motor5;

      const b5 = this.createBeacon(1.8, 5.2, 0);
      g5.add(b5);
      this.registerMachine("M-05", g5, b5);

      // M-06: Twin Screw Press (Bottleneck Kritis, x = 5.8)
      const g6 = new THREE.Group();
      const pressBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 2.2), this.mat(0x2f5743, 0.8, 0.25));
      pressBody.position.set(5.8, 1.15, 0);
      g6.add(pressBody);

      const screw1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.6, 14), this.mat(0xf2be5c, 0.9, 0.2));
      screw1.rotation.z = Math.PI / 2;
      screw1.position.set(5.8, 1.35, 0.42);
      g6.add(screw1);

      const screw2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.6, 14), this.mat(0xf2be5c, 0.9, 0.2));
      screw2.rotation.z = Math.PI / 2;
      screw2.position.set(5.8, 1.35, -0.42);
      g6.add(screw2);
      this.animatedParts.screw1 = screw1;
      this.animatedParts.screw2 = screw2;

      const b6 = this.createBeacon(5.8, 3.1, 0);
      g6.add(b6);
      this.registerMachine("M-06", g6, b6);

      // M-07: Vibrating Screen & Sand Cyclone (x = 10.2)
      const g7 = new THREE.Group();
      const screenDeck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 2.2), this.mat(0x47735c, 0.7, 0.35));
      screenDeck.position.set(10.2, 1.5, 0);
      screenDeck.rotation.z = -0.12;
      g7.add(screenDeck);
      this.animatedParts.screenDeck = screenDeck;

      const stand7 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 2.0), this.mat(0x1f362b, 0.5, 0.5));
      stand7.position.set(10.2, 0.55, 0);
      g7.add(stand7);

      const b7 = this.createBeacon(10.2, 3.1, 0);
      g7.add(b7);
      this.registerMachine("M-07", g7, b7);

      // M-08: Continuous Settling Tank & Oil Purifier + CPO Storage (x = 15.2)
      const g8 = new THREE.Group();
      const cstTank = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 4.0, 24), this.mat(0x355d4a, 0.78, 0.28));
      cstTank.position.set(14.5, 2.0, -0.6);
      g8.add(cstTank);

      // Tangki CPO Emas (Storage Tank)
      const cpoShell = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.45, 3.6, 24),
        new THREE.MeshStandardMaterial({ color: 0xf2be5c, metalness: 0.75, roughness: 0.25, transparent: true, opacity: 0.85 })
      );
      cpoShell.position.set(18.0, 1.8, 0.8);
      g8.add(cpoShell);
      this.animatedParts.cpoShell = cpoShell;

      const b8 = this.createBeacon(15.8, 4.7, 0);
      g8.add(b8);
      this.registerMachine("M-08", g8, b8);

      // Pipa Penghubung Antar Stasiun
      const pipeMat = this.mat(0x284738, 0.7, 0.3);
      const mainLine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 34, 12), pipeMat);
      mainLine.rotation.z = Math.PI / 2;
      mainLine.position.set(0, 0.8, 1.8);
      this.scene.add(mainLine);
    }

    buildFlowParticles() {
      this.particles = [];
      const pGeo = new THREE.SphereGeometry(0.18, 10, 10);
      for (let i = 0; i < 36; i++) {
        const isOil = i >= 20;
        const pMat = new THREE.MeshBasicMaterial({ color: isOil ? 0xf2be5c : 0xa7ef75 });
        const mesh = new THREE.Mesh(pGeo, pMat);
        const progress = i / 36;
        mesh.position.set(-17 + progress * 35, isOil ? 1.1 : 1.7, isOil ? 1.8 : 0);
        this.scene.add(mesh);
        this.particles.push({ mesh, progress });
      }
    }

    setCameraPreset(preset) {
      const presets = {
        overview: { target: [0, 1.5, 0], radius: 33, theta: 0.55, phi: 0.98 },
        sterilizer: { target: [-11.5, 1.8, 0], radius: 15, theta: 0.4, phi: 1.05 },
        press: { target: [4.2, 1.6, 0], radius: 13.5, theta: 0.35, phi: 1.02 },
        cpo: { target: [15.5, 2.0, 0], radius: 14.5, theta: 0.45, phi: 1.0 }
      };
      const p = presets[preset] || presets.overview;
      this.desiredTarget.set(...p.target);
      this.desiredSpherical = { radius: p.radius, theta: p.theta, phi: p.phi };
    }

    updateCameraPosition() {
      const { radius, theta, phi } = this.camSpherical;
      const sinPhi = Math.sin(phi);
      this.camera.position.set(
        this.camTarget.x + radius * sinPhi * Math.sin(theta),
        this.camTarget.y + radius * Math.cos(phi),
        this.camTarget.z + radius * sinPhi * Math.cos(theta)
      );
      this.camera.lookAt(this.camTarget);
    }

    bindControls() {
      let dragging = false;
      let prevX = 0;
      let prevY = 0;
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      this.canvas.addEventListener("pointerdown", (e) => {
        dragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
        this.downX = e.clientX;
        this.downY = e.clientY;
      });

      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        this.desiredSpherical.theta -= dx * 0.007;
        this.desiredSpherical.phi = Math.max(0.35, Math.min(1.42, this.desiredSpherical.phi - dy * 0.007));
      });

      window.addEventListener("pointerup", (e) => {
        if (!dragging) return;
        dragging = false;
        const dist = Math.hypot(e.clientX - this.downX, e.clientY - this.downY);
        if (dist < 5) {
          const rect = this.canvas.getBoundingClientRect();
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, this.camera);
          const hits = raycaster.intersectObjects(this.clickableObjects);
          if (hits.length > 0 && hits[0].object.userData.machineId) {
            this.selectedId = hits[0].object.userData.machineId;
            if (this.onSelectMachine) this.onSelectMachine(this.selectedId);
          }
        }
      });

      this.canvas.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.desiredSpherical.radius = Math.max(9, Math.min(48, this.desiredSpherical.radius + e.deltaY * 0.015));
        },
        { passive: false }
      );
    }

    updateState(machineStates, simParams) {
      this.machineStates = machineStates;
      this.simParams = simParams;

      if (!this.useWebGL) return;

      let totalQueue = 0;
      machineStates.forEach((m) => {
        totalQueue += m.queue;
        const beacon = this.beacons[m.id];
        if (beacon) {
          const hex = m.level === "crit" ? 0xef746f : m.level === "warn" ? 0xeab354 : 0xa7ef75;
          beacon.material.color.setHex(hex);
          beacon.material.emissive.setHex(hex);
        }
      });

      if (this.animatedParts.tbsPile) {
        const scale = Math.min(2.1, 0.75 + totalQueue * 0.05);
        this.animatedParts.tbsPile.scale.set(scale, scale, scale);
      }
    }

    onResize() {
      if (!this.useWebGL) return;
      const wrap = this.canvas.parentElement;
      const w = wrap.clientWidth || 720;
      const h = this.canvas.clientHeight || 440;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    animate() {
      requestAnimationFrame(() => this.animate());

      // Smooth camera interpolation
      this.camSpherical.radius += (this.desiredSpherical.radius - this.camSpherical.radius) * 0.1;
      this.camSpherical.theta += (this.desiredSpherical.theta - this.camSpherical.theta) * 0.1;
      this.camSpherical.phi += (this.desiredSpherical.phi - this.camSpherical.phi) * 0.1;
      this.camTarget.lerp(this.desiredTarget, 0.1);
      this.updateCameraPosition();

      if (this.simParams.running) {
        const speedFactor = (this.simParams.arrival / 32) * (this.simParams.speed / 3);
        this.clockTime += 0.02 * speedFactor;

        if (this.animatedParts.thresherDrum) {
          this.animatedParts.thresherDrum.rotation.x += 0.03 * speedFactor;
        }
        if (this.animatedParts.digesterMotor) {
          this.animatedParts.digesterMotor.rotation.y += 0.06 * speedFactor;
        }
        if (this.animatedParts.screw1 && this.animatedParts.screw2) {
          const rpmFactor = this.simParams.pressRpm / 100;
          this.animatedParts.screw1.rotation.x += 0.07 * speedFactor * rpmFactor;
          this.animatedParts.screw2.rotation.x -= 0.07 * speedFactor * rpmFactor;
        }
        if (this.animatedParts.screenDeck) {
          this.animatedParts.screenDeck.position.y = 1.5 + Math.sin(this.clockTime * 14) * 0.05;
        }
        if (this.animatedParts.steamGroup) {
          this.animatedParts.steamGroup.children.forEach((s, idx) => {
            s.position.y = 2.9 + ((this.clockTime * 1.4 + idx * 0.35) % 1.4);
          });
        }

        // Gerakkan partikel material sepanjang lini mesin
        this.particles.forEach((p) => {
          p.progress = (p.progress + 0.0022 * speedFactor) % 1;
          const x = -17 + p.progress * 35;
          const isOil = x > 6.5;
          p.mesh.material.color.setHex(isOil ? 0xf2be5c : 0xa7ef75);
          p.mesh.position.set(x, isOil ? 0.95 : 1.75, isOil ? 1.8 : 0);
        });
      }

      this.renderer.render(this.scene, this.camera);
    }

    initFallback2D() {
      const ctx = this.canvas.getContext("2d");
      const draw = () => {
        const w = (this.canvas.width = this.canvas.parentElement.clientWidth || 700);
        const h = (this.canvas.height = 360);
        ctx.fillStyle = "#091712";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#a7ef75";
        ctx.font = "13px 'DM Mono', monospace";
        ctx.fillText("PKS 2D SCHEMATIC FALLBACK (8 STASIUN MESIN TBS → CPO)", 20, 32);

        const cols = Math.max(1, this.machineStates.length);
        const slot = (w - 40) / cols;
        this.machineStates.forEach((m, i) => {
          const x = 20 + i * slot + 6;
          const bw = slot - 12;
          ctx.fillStyle = m.level === "crit" ? "#3b1c1b" : m.level === "warn" ? "#382c17" : "#152b20";
          ctx.fillRect(x, 80, bw, 170);
          ctx.strokeStyle = m.level === "crit" ? "#ef746f" : m.level === "warn" ? "#eab354" : "#a7ef75";
          ctx.strokeRect(x, 80, bw, 170);
          ctx.fillStyle = "#edf5ef";
          ctx.fillText(m.id, x + 8, 108);
          ctx.fillText(`${m.util.toFixed(0)}%`, x + 8, 138);
        });
        requestAnimationFrame(draw);
      };
      draw();
    }
  }

  window.PalmOilPlant3D = PalmOilPlant3D;
})();
