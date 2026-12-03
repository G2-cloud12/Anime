import * as THREE from 'three';
import { worlds } from '../data/worlds.js';

const isMobile = () => window.matchMedia('(max-width: 700px)').matches || navigator.maxTouchPoints > 0;

export class SceneManager {
  constructor(canvas, { onHotspot, onWorldReady } = {}) {
    this.canvas = canvas;
    this.onHotspot = onHotspot;
    this.onWorldReady = onWorldReady;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x5d506d, 18, 88);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 150);
    this.camera.position.set(0, 4.7, 13);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile(), alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.35 : 1.8));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.pointerTarget = new THREE.Vector2();
    this.pointerEase = new THREE.Vector2();
    this.hotspots = [];
    this.particles = null;
    this.currentWorld = 0;
    this.transitioning = false;
    this.disposed = false;
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onResize = this.onResize.bind(this);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('resize', this.onResize);
    this.buildWorld(0);
    this.animate();
  }

  createMaterial(color, roughness = 0.82, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  }

  addMesh(geometry, material, position, parent = this.worldGroup, rotation) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  box(parent, size, position, material, rotation) {
    return this.addMesh(new THREE.BoxGeometry(...size), material, position, parent, rotation);
  }

  cone(parent, radius, height, position, material, segments = 7) {
    return this.addMesh(new THREE.ConeGeometry(radius, height, segments), material, position, parent);
  }

  buildWorld(index) {
    this.currentWorld = index;
    const world = worlds[index];
    this.clearWorld();
    this.scene.background = new THREE.Color(world.palette.sky);
    this.scene.fog = new THREE.Fog(world.palette.fog, 15, index === 2 ? 105 : 76);
    this.ambient = new THREE.HemisphereLight(world.palette.light, world.palette.ground, index === 1 ? 1.45 : 1.8);
    this.sun = new THREE.DirectionalLight(world.palette.light, index === 1 ? 2 : 2.8);
    this.sun.position.set(-7, 12, 8);
    this.scene.add(this.ambient, this.sun);
    const floorMaterial = this.createMaterial(world.palette.ground, 0.9, { metalness: index === 1 ? 0.5 : 0 });
    this.box(this.worldGroup, [160, 0.3, 160], [0, -0.5, 0], floorMaterial);
    this.addSky(world);
    this.addBackdrop(world, index);
    if (index === 0) this.addSakuraTown(world);
    if (index === 1) this.addNeonTokyo(world);
    if (index === 2) this.addSkyKingdom(world);
    if (index === 3) this.addAcademy(world);
    this.addHotspot(world, index);
    this.addParticles(index, world);
    this.camera.position.set(0, index === 2 ? 7 : 4.7, index === 2 ? 17 : 13);
    this.camera.lookAt(0, index === 2 ? 1.5 : 1.1, 0);
    this.onWorldReady?.(index);
  }

  addSky(world) {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(110, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: world.palette.sky, side: THREE.BackSide, fog: false }),
    );
    sky.position.y = -7;
    this.worldGroup.add(sky);
    for (let i = 0; i < 3; i += 1) {
      const light = new THREE.Mesh(
        new THREE.SphereGeometry(2.6 - i * 0.5, 16, 12),
        new THREE.MeshBasicMaterial({ color: world.palette.light, transparent: true, opacity: 0.045 - i * 0.01 }),
      );
      light.position.set(-5.4, 5.7, -15 - i * 2);
      this.worldGroup.add(light);
    }
  }

  addBackdrop(world, index) {
    const mountainMaterial = this.createMaterial(index === 2 ? 0x7d9bb3 : world.palette.ground, 1);
    for (let i = 0; i < 9; i += 1) {
      const x = (i - 4) * 9;
      const height = 5 + ((i * 13) % 8);
      this.cone(this.worldGroup, 5 + (i % 3), height, [x, height / 2 - 0.1, -28 - (i % 2) * 3], mountainMaterial, 5);
    }
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: index === 2 ? 0.3 : 0.13, roughness: 1 });
    for (let i = 0; i < (isMobile() ? 5 : 9); i += 1) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 4; j += 1) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + ((i + j) % 3) * 0.36, 10, 8), cloudMat);
        puff.position.set(j * 1.5, Math.sin(j * 2) * 0.3, 0);
        cloud.add(puff);
      }
      cloud.position.set(((i * 17) % 44) - 22, 7 + (i % 4) * 1.5, -17 - (i % 3) * 5);
      cloud.userData.drift = 0.1 + (i % 3) * 0.04;
      this.worldGroup.add(cloud);
      (this.clouds ||= []).push(cloud);
    }
  }

  addBuilding(x, z, width, height, depth, wall, roof, signColor) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const wallMat = this.createMaterial(wall);
    const roofMat = this.createMaterial(roof, 0.77);
    this.box(group, [width, height, depth], [0, height / 2, 0], wallMat);
    this.box(group, [width + 0.8, 0.35, depth + 0.8], [0, height + 0.13, 0], roofMat);
    this.cone(group, width * 0.74, height * 0.34, [0, height + 0.42, 0], roofMat, 4);
    const windowMat = this.createMaterial(signColor, 0.35, { emissive: signColor, emissiveIntensity: 0.55 });
    const windowCount = Math.max(2, Math.floor(width / 1.2));
    for (let i = 0; i < windowCount; i += 1) {
      this.box(group, [0.35, 0.75, 0.08], [(i - (windowCount - 1) / 2) * (width / windowCount), height * 0.45, depth / 2 + 0.06], windowMat);
    }
    this.box(group, [0.78, height * 0.46, 0.08], [0, height * 0.23, depth / 2 + 0.1], this.createMaterial(0x332c42));
    this.worldGroup.add(group);
    return group;
  }

  addTree(x, z, scale, blossom, night = false) {
    const trunk = this.createMaterial(0x493747);
    const leaf = this.createMaterial(blossom, 0.92, night ? { emissive: blossom, emissiveIntensity: 0.13 } : {});
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    this.box(group, [0.32 * scale, 2.7 * scale, 0.32 * scale], [0, 1.35 * scale, 0], trunk, [0.04, 0, -0.08]);
    for (let i = 0; i < 7; i += 1) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.85 + (i % 3) * 0.2) * scale, 1), leaf);
      b.position.set(Math.sin(i * 3.1) * 1.15 * scale, (2.2 + (i % 4) * 0.47) * scale, Math.cos(i * 2.4) * 0.7 * scale);
      b.scale.set(1.2, 0.72, 0.92);
      group.add(b);
    }
    this.worldGroup.add(group);
    return group;
  }

  addSakuraTown(world) {
    const road = this.createMaterial(0x383344);
    this.box(this.worldGroup, [6.8, 0.06, 110], [0, -0.29, 0], road);
    for (let i = 0; i < 5; i += 1) {
      const z = -13 + i * 6.3;
      this.addBuilding(-8 - (i % 2), z, 4.7, 3.2 + (i % 2) * 0.5, 4.2, i % 2 ? 0x5a4058 : 0x634d59, 0x312c43, 0xffcf9e);
      this.addBuilding(8 + (i % 2), z - 1.4, 4.2, 2.9 + (i % 3) * 0.35, 4.7, 0x594453, 0x312a41, 0xffc59c);
      this.addTree(-4.3, z + 1.2, 1.1, 0xffb3c8);
      if (i % 2 === 0) this.addTree(4.4, z - 2, 0.88, 0xf49cbb);
    }
    for (let i = 0; i < 8; i += 1) {
      const lantern = this.box(this.worldGroup, [0.18, 0.9, 0.18], [i % 2 ? 3.8 : -3.8, 1, -10 + i * 3.8], this.createMaterial(0xffc894, 0.4, { emissive: 0xffa75e, emissiveIntensity: 1 }));
      lantern.userData.glow = true;
    }
  }

  addNeonTokyo(world) {
    const street = this.createMaterial(0x17243a, 0.22, { metalness: 0.76, roughness: 0.22 });
    this.box(this.worldGroup, [9, 0.12, 100], [0, -0.25, 0], street);
    for (let i = 0; i < 6; i += 1) {
      const z = -15 + i * 6;
      const colors = [0x2d3354, 0x25314b, 0x30304e];
      this.addBuilding(-8.5 - (i % 2), z, 4.4, 6 + (i % 3) * 2.1, 4, colors[i % 3], 0x191c36, i % 2 ? 0x71e8ff : 0xff70ba);
      this.addBuilding(8.5 + (i % 2), z - 2, 4.3, 5.5 + (i % 4) * 1.65, 4.2, colors[(i + 1) % 3], 0x191c36, i % 2 ? 0xff70ba : 0x71e8ff);
      this.box(this.worldGroup, [0.16, 1.7, 0.14], [-5.3 - (i % 2), 3 + (i % 3), z + 1.8], this.createMaterial(0x76ecff, 0.25, { emissive: 0x23a9e0, emissiveIntensity: 1.4 }));
      this.box(this.worldGroup, [0.14, 1.4, 0.12], [5.4 + (i % 2), 2.7 + (i % 2), z - 0.3], this.createMaterial(0xff76c9, 0.25, { emissive: 0xd8398c, emissiveIntensity: 1.3 }));
    }
    const rainCount = isMobile() ? 360 : 900;
    const rainGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 38;
      positions[i * 3 + 1] = Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 45;
    }
    rainGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainPositions = positions;
    this.rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: 0x92dfff, size: 0.035, transparent: true, opacity: 0.65 }));
    this.worldGroup.add(this.rain);
  }

  addSkyKingdom(world) {
    const stone = this.createMaterial(0xa6a8a0);
    const moss = this.createMaterial(0x718879);
    for (let i = 0; i < 5; i += 1) {
      const x = (i - 2) * 7;
      const z = -8 - (i % 2) * 5;
      const island = new THREE.Group();
      island.position.set(x, 3.7 + (i % 3) * 2.2, z);
      this.box(island, [5.5, 0.8, 4.8], [0, 0, 0], stone, [0, 0.07, 0]);
      this.cone(island, 2.1, 4.2, [0, -2.35, 0], moss, 6);
      this.box(island, [3, 0.18, 2.4], [0, 0.52, 0], moss);
      this.box(island, [0.55, 2.4, 0.55], [0, 1.7, 0], stone);
      this.cone(island, 1.25, 1.25, [0, 3.35, 0], this.createMaterial(0x637b83), 4);
      this.worldGroup.add(island);
      island.userData.floatOffset = i * 1.7;
    }
    for (let i = 0; i < 3; i += 1) {
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.4, 6, 8), new THREE.MeshBasicMaterial({ color: 0xa2e9f4, transparent: true, opacity: 0.32 }));
      water.position.set(-10 + i * 10, 0.7, -11);
      this.worldGroup.add(water);
      this.waterfalls ||= [];
      this.waterfalls.push(water);
    }
    this.addTree(-2.2, -7, 0.83, 0xd8d5bc);
    this.addTree(8.5, -11, 0.75, 0xe9c9ae);
  }

  addAcademy(world) {
    const path = this.createMaterial(0x33394c);
    this.box(this.worldGroup, [7, 0.06, 90], [0, -0.29, 0], path);
    const school = this.addBuilding(0, -7, 15, 5.5, 5.5, 0x41445f, 0x272d49, 0xffe6ad);
    this.box(school, [18, 0.35, 1], [0, 4.4, 3.25], this.createMaterial(0x333a58));
    for (let i = 0; i < 4; i += 1) {
      this.box(school, [1.1, 1.2, 0.1], [-5.4 + i * 3.6, 2.8, 2.81], this.createMaterial(0xffd989, 0.3, { emissive: 0xf1ba71, emissiveIntensity: 0.8 }));
    }
    for (let i = 0; i < 4; i += 1) {
      this.addTree(-8 + i * 5.2, 3 - (i % 2), 0.9 + (i % 2) * 0.18, 0x8c86bc, true);
    }
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 14), new THREE.MeshBasicMaterial({ color: 0xe0e4ff }));
    moon.position.set(8, 10, -20);
    this.worldGroup.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.8, 18, 14), new THREE.MeshBasicMaterial({ color: 0xb9c8ff, transparent: true, opacity: 0.15 }));
    halo.position.copy(moon.position);
    this.worldGroup.add(halo);
  }

  addHotspot(world, index) {
    const orbMaterial = new THREE.MeshBasicMaterial({ color: world.palette.accent, transparent: true, opacity: 0.9 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), orbMaterial);
    orb.position.set(index === 2 ? 0 : 1.2, index === 2 ? 7.3 : 2.3, index === 1 ? -5.7 : -3.8);
    orb.userData.hotspot = world.hotspot;
    this.worldGroup.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 8, 32), new THREE.MeshBasicMaterial({ color: world.palette.accent, transparent: true, opacity: 0.72 }));
    ring.position.copy(orb.position);
    ring.userData.ring = true;
    this.worldGroup.add(ring);
    this.hotspots = [orb];
    this.hotspotRing = ring;
  }

  addParticles(index, world) {
    const count = isMobile() ? 170 : 420;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 12 - 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      velocities[i] = 0.18 + Math.random() * 0.6;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: world.palette.accent,
      size: index === 1 ? 0.045 : 0.075,
      transparent: true,
      opacity: index === 1 ? 0.56 : 0.77,
      depthWrite: false,
    }));
    this.particlePositions = positions;
    this.particleVelocities = velocities;
    this.worldGroup.add(this.particles);
  }

  clearWorld() {
    for (const light of [this.ambient, this.sun]) {
      if (light) this.scene.remove(light);
    }
    this.worldGroup.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      }
    });
    this.worldGroup.clear();
    this.clouds = [];
    this.waterfalls = [];
    this.hotspots = [];
    this.rain = null;
    this.particles = null;
  }

  onPointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerTarget.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointer.set(this.pointerTarget.x, this.pointerTarget.y);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.hotspots);
    this.canvas.style.cursor = hit.length ? 'pointer' : 'grab';
  }

  onPointerDown(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.hotspots);
    if (hit.length) this.onHotspot?.(hit[0].object.userData.hotspot);
  }

  onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.35 : 1.8));
    this.renderer.setSize(width, height);
  }

  transitionTo(index) {
    if (this.transitioning) {
      this.queuedWorld = index;
      return;
    }
    if (index === this.currentWorld) return;
    this.transitioning = true;
    this.canvas.classList.add('world-changing');
    window.setTimeout(() => {
      this.buildWorld(index);
      this.canvas.classList.remove('world-changing');
      window.setTimeout(() => {
        this.transitioning = false;
        if (this.queuedWorld !== undefined) {
          const nextWorld = this.queuedWorld;
          this.queuedWorld = undefined;
          if (nextWorld !== this.currentWorld) this.transitionTo(nextWorld);
        }
      }, 250);
    }, 420);
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const delta = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    const time = (now - this.startTime) / 1000;
    this.lastFrameTime = now;
    this.pointerEase.lerp(this.pointerTarget, 0.035);
    this.camera.position.x += (this.pointerEase.x * 1.1 - this.camera.position.x) * 0.018;
    this.camera.position.y += ((this.currentWorld === 2 ? 7 : 4.7) + this.pointerEase.y * 0.42 - this.camera.position.y) * 0.016;
    this.camera.lookAt(this.pointerEase.x * 0.3, this.currentWorld === 2 ? 1.5 : 1.05, 0);
    this.clouds?.forEach((cloud, i) => { cloud.position.x += Math.sin(time * 0.12 + i) * 0.0015; });
    if (this.hotspotRing) {
      this.hotspotRing.rotation.z = time * 0.42;
      this.hotspotRing.scale.setScalar(1 + Math.sin(time * 2.2) * 0.08);
    }
    if (this.particles && this.particlePositions) {
      for (let i = 0; i < this.particleVelocities.length; i += 1) {
        const n = i * 3;
        this.particlePositions[n + 1] += this.particleVelocities[i] * delta * (this.currentWorld === 1 ? -1.5 : -0.34);
        this.particlePositions[n] += Math.sin(time * 0.4 + i) * delta * 0.08;
        if (this.particlePositions[n + 1] < -1.4) this.particlePositions[n + 1] = 10.5;
      }
      this.particles.geometry.attributes.position.needsUpdate = true;
    }
    if (this.rain && this.rainPositions) {
      for (let i = 0; i < this.rainPositions.length / 3; i += 1) {
        const n = i * 3;
        this.rainPositions[n + 1] -= delta * 11;
        if (this.rainPositions[n + 1] < 0) this.rainPositions[n + 1] = 18;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    this.waterfalls?.forEach((water, i) => { water.position.y = 0.7 + Math.sin(time * 2 + i) * 0.12; });
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('resize', this.onResize);
    this.clearWorld();
    this.renderer.dispose();
  }
}
