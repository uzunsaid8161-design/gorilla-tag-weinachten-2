// Menü und HUD als Texturflächen in VR, Bedienung per Laserpointer
import * as THREE from 'three';
const W = 768, H = 768;
function panel(w, h, pw, ph) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }));
  mesh.renderOrder = 10; mesh.visible = false;
  return { mesh, tex, g: c.getContext('2d') };
}
export class VRMenu {
  constructor(scene) {
    this.menu = panel(W, H, 0.9, 0.9); this.hud = panel(512, 256, 0.44, 0.22);
    scene.add(this.menu.mesh, this.hud.mesh);
    this.buttons = []; this.hover = -1; this.ray = new THREE.Raycaster();
    this.laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffff66 }));
    this.laser.visible = false; scene.add(this.laser);
  }
  get open() { return this.menu.mesh.visible; }
  show(on, head, quat) {
    this.menu.mesh.visible = on; this.laser.visible = on;
    if (on && head) {
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(quat).setY(0).normalize();
      this.menu.mesh.position.copy(head).addScaledVector(f, 0.9);
      this.menu.mesh.lookAt(head);
    }
  }
  // items: [{label, action, on}]
  draw(title, items) {
    this.items = items; this.title = title; this.buttons = [];
    const g = this.menu.g; g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1c4a34f2'); bg.addColorStop(1, '#081612f2');
    g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 44); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffffff40'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 34px sans-serif';
    title.split('\n').forEach((l, i) => g.fillText(l, W / 2, 34 + i * 40));
    items.forEach((it, i) => {
      const cols = items.length > 10 ? 3 : 2, bw = (W - 24) / cols - 12;
      const b = { x: 18 + (i % cols) * (bw + 12), y: 160 + Math.floor(i / cols) * 84, w: bw, h: 74, it }; this.buttons.push(b);
      const hov = i === this.hover, grd = g.createLinearGradient(0, b.y, 0, b.y + b.h), stops = hov ? ['#ffc850', '#e8781a'] : it.on ? ['#4aa8ff', '#1c5cc0'] : ['#5fd07c', '#2b8a52'];
      grd.addColorStop(0, stops[0]); grd.addColorStop(1, stops[1]);
      g.fillStyle = '#00000070'; g.beginPath(); g.roundRect(b.x, b.y + 6, b.w, b.h, 20); g.fill();
      g.fillStyle = grd; g.beginPath(); g.roundRect(b.x - (hov ? 4 : 0), b.y - (hov ? 3 : 0), b.w + (hov ? 8 : 0), b.h + (hov ? 6 : 0), 20); g.fill();
      g.fillStyle = '#fff'; g.font = '30px sans-serif'; g.fillText(it.label, b.x + b.w / 2, b.y + b.h / 2, b.w - 12);
    });
    this.menu.tex.needsUpdate = true;
  }
  point(origin, dir, click) {
    this.ray.set(origin, dir);
    const hit = this.ray.intersectObject(this.menu.mesh)[0];
    this.laser.position.copy(origin); this.laser.lookAt(origin.clone().sub(dir)); this.laser.scale.z = hit ? hit.distance : 1.5;
    let h = -1;
    if (hit) { const x = hit.uv.x * W, y = (1 - hit.uv.y) * H; h = this.buttons.findIndex(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); }
    if (h !== this.hover) { this.hover = h; this.draw(this.title, this.items); }
    if (click && h >= 0) this.buttons[h].it.action();
  }
  drawHud(lines) {
    const g = this.hud.g; g.clearRect(0, 0, 512, 256);
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5;
    lines.forEach((l, i) => { g.strokeText(l, 256, 40 + i * 38, 500); g.fillStyle = '#fff'; g.fillText(l, 256, 40 + i * 38, 500); });
    this.hud.tex.needsUpdate = true;
  }
}
