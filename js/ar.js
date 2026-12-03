// AR viewer: QR opens ar.html?id=001 -> camera tracks the card's front picture
// -> the picture pops up from the card with a name label and sparkles.
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const card = window.getCard(params.get('id') || '001') || window.CARDS[0];
const cat = window.CATEGORIES[card.cat];
const brand = window.AR_CONFIG || {};
let lang = 'ko';

document.documentElement.style.setProperty('--cat', cat.color);
document.documentElement.style.setProperty('--cat-soft', cat.accent);
document.title = `${card.ko} | ${brand.BRAND_KO || 'AR 카드'}`;

// ---------- text / UI ----------
function fillText() {
  const ko = lang === 'ko';
  $('introCat').textContent = `${card.id} · ${ko ? cat.ko : cat.en}`;
  $('introName').textContent = ko ? card.ko : card.en;
  $('introEn').textContent = ko ? `${card.en} · ${card.rom}` : `${card.ko} · ${card.rom}`;
  $('introDesc').textContent = ko ? card.desc : card.descEn;
  $('hudEmoji').textContent = card.emoji;
  $('hudName').textContent = ko ? card.ko : card.en;
  $('hudSub').textContent = ko ? `${card.en} · ${card.rom}` : `${card.ko} (${card.rom})`;
  $('hudDesc').textContent = ko ? card.desc : card.descEn;
  $('btnLang').textContent = ko ? 'EN' : '한';
}
fillText();

let arFailed = false;
const status = (t) => { $('status').textContent = arFailed ? '' : (t || ''); };
const hint = (show, text) => {
  if (text) $('hint').textContent = text;
  $('hint').classList.toggle('off', !show);
};

function speak() {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const ko = lang === 'ko';
  const u = new SpeechSynthesisUtterance(ko ? `${card.ko}. ${card.desc}` : `${card.en}. ${card.descEn}`);
  u.lang = ko ? 'ko-KR' : 'en-US';
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

$('btnSpeak').onclick = speak;
$('btnLang').onclick = () => { lang = lang === 'ko' ? 'en' : 'ko'; fillText(); };
$('btnBack').onclick = () => location.reload();

const art = await window.ARC.loadCardImage(card);
$('introImg').src = art.url;

// ---------- 3D content shared by AR and preview ----------
function canvasTexture(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function labelTexture() {
  return canvasTexture(1024, 280, (g, w, h) => {
    const r = 60;
    g.fillStyle = cat.color;
    g.beginPath();
    g.roundRect(8, 8, w - 16, h - 16, r);
    g.fill();
    g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 120px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    g.fillText(card.ko, w / 2, h * 0.42);
    g.font = '600 54px "Segoe UI",sans-serif';
    g.fillText(card.en, w / 2, h * 0.78);
  });
}

function glyphTexture(ch, color) {
  return canvasTexture(128, 128, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = color || '#fff';
    g.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    g.fillText(ch, w / 2, h / 2 + 6);
  });
}

function glowTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, cat.accent);
    grd.addColorStop(0.5, cat.color + '88');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, w);
  });
}

function buildContent(image) {
  const aspect = image.height / image.width; // target height when width = 1
  const root = new THREE.Group();

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  glow.position.z = 0.002;
  root.add(glow);

  // Pivot on the bottom edge of the picture, so it stands up like a pop-up book.
  const pivot = new THREE.Group();
  pivot.position.set(0, -aspect / 2, 0.01);
  root.add(pivot);

  const holder = new THREE.Group();
  pivot.add(holder);

  const tex = new THREE.Texture(image);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, aspect + 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  frame.position.set(0, aspect / 2, -0.003);
  const pic = new THREE.Mesh(
    new THREE.PlaneGeometry(1, aspect),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  pic.position.set(0, aspect / 2, 0);
  holder.add(frame, pic);

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9 * 280 / 1024),
    new THREE.MeshBasicMaterial({ map: labelTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false })
  );
  label.position.set(0, aspect + 0.22, 0.02);
  holder.add(label);

  // Sparkles rising from the card: the card's emoji plus stars.
  const sparkles = [];
  const texEmoji = glyphTexture(card.emoji);
  const texStar = glyphTexture('✦', cat.accent);
  const rand = window.ARC.rng(card.id);
  for (let i = 0; i < 26; i++) {
    const isEmoji = i % 4 === 0;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: isEmoji ? texEmoji : texStar, transparent: true, depthWrite: false }));
    const a = rand() * Math.PI * 2, d = 0.25 + rand() * 0.45;
    s.userData = { x: Math.cos(a) * d, y: Math.sin(a) * d * aspect, speed: 0.15 + rand() * 0.25, phase: rand(), size: isEmoji ? 0.16 : 0.07 + rand() * 0.05 };
    s.scale.setScalar(0.001);
    root.add(s);
    sparkles.push(s);
  }

  let t0 = null;
  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
  const clamp = (x) => Math.min(1, Math.max(0, x));

  return {
    root,
    reset() { t0 = null; },
    update(t) {
      if (t0 === null) t0 = t;
      const e = t - t0;
      const p = clamp(e / 0.9);
      const k = easeOutBack(p);
      pivot.rotation.x = k * Math.PI * 0.42;
      pivot.rotation.z = p >= 1 ? Math.sin(t * 1.3) * 0.04 : 0;
      holder.scale.setScalar(0.55 + 0.45 * k);
      holder.position.y = p >= 1 ? Math.sin(t * 2) * 0.03 : 0;
      label.material.opacity = clamp((e - 0.7) / 0.4);
      label.scale.setScalar(0.6 + 0.4 * clamp((e - 0.7) / 0.4));
      glow.material.opacity = 0.55 + Math.sin(t * 3) * 0.2;
      for (const s of sparkles) {
        const u = s.userData;
        const f = (t * u.speed + u.phase) % 1;
        s.position.set(u.x + Math.sin(t + u.phase * 6) * 0.03, u.y, 0.05 + f * 1.0);
        s.material.opacity = Math.sin(Math.PI * f) * clamp(e / 0.6);
        s.scale.setScalar(u.size * (0.6 + 0.4 * Math.sin(Math.PI * f)));
      }
    },
  };
}

// ---------- Mode 1: camera AR (MindAR image tracking) ----------
async function targetSource() {
  // A precompiled target (targets/001.mind) loads instantly; otherwise compile now.
  const pre = `targets/${card.id}.mind`;
  try {
    const res = await fetch(pre, { method: 'HEAD' });
    if (res.ok) return pre;
  } catch (e) { /* compile below */ }
  const { Compiler } = await import('mindar-image');
  const compiler = new Compiler();
  await compiler.compileImageTargets([art.img], (p) => status(`카드 그림을 준비하는 중… ${Math.round(p)}%`));
  const data = await compiler.exportData();
  return URL.createObjectURL(new Blob([data]));
}

async function startAR() {
  $('intro').hidden = true;
  $('hud').hidden = false;
  hint(false);
  status('AR을 준비하는 중…');
  try {
    const [{ MindARThree }, src] = await Promise.all([import('mindar-image-three'), targetSource()]);
    const mind = new MindARThree({
      container: $('stage'),
      imageTargetSrc: src,
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.0001, filterBeta: 0.001,
    });
    const { renderer, scene, camera } = mind;
    const content = buildContent(art.img);
    const anchor = mind.addAnchor(0);
    anchor.group.add(content.root);
    content.root.visible = false;
    anchor.onTargetFound = () => { content.reset(); content.root.visible = true; hint(false); status(''); };
    anchor.onTargetLost = () => { hint(true, '카드 그림을 다시 비춰 주세요'); };
    status('카메라를 켜는 중…');
    await mind.start();
    status('');
    hint(true, '카드 앞면 그림을 화면 가운데에 맞춰 주세요');
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      content.update(clock.getElapsedTime());
      renderer.render(scene, camera);
    });
  } catch (err) {
    console.error(err);
    status('');
    arFailed = true;
    hint(true, '카메라를 쓸 수 없어서 3D 보기로 전환했어요');
    startPreview(true);
  }
}

// ---------- Mode 2: preview without camera ----------
function startPreview(fromAR) {
  $('intro').hidden = true;
  $('hud').hidden = false;
  if (!fromAR) hint(true, '화면을 끌어서 돌려 보세요');
  setTimeout(() => hint(false), 3500);
  const stage = $('stage');
  stage.innerHTML = '';
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f4efe2');
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.01, 50);
  const placeCamera = () => {
    const portrait = innerWidth / innerHeight < 1;
    const d = portrait ? 4.8 : 3.4;
    camera.position.set(0, d * 0.55, d * 0.85);
    camera.lookAt(0, portrait ? 0.35 : 0.5, 0);
  };
  placeCamera();

  const world = new THREE.Group();
  world.position.y = -0.1;
  scene.add(world);

  const table = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.MeshBasicMaterial({ color: '#e7dcc4' }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.003;
  world.add(table);

  // The printed card lying on the table (what the camera would see).
  const aspect = art.img.height / art.img.width;
  const baseTex = new THREE.Texture(art.img);
  baseTex.colorSpace = THREE.SRGBColorSpace; baseTex.needsUpdate = true;
  const cardBase = new THREE.Group();
  cardBase.rotation.x = -Math.PI / 2;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.24, aspect * 1.6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  paper.position.set(0, -aspect * 0.2, -0.001);
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(1, aspect), new THREE.MeshBasicMaterial({ map: baseTex, transparent: true, opacity: 0.35 }));
  cardBase.add(paper, flat);
  world.add(cardBase);

  const content = buildContent(art.img);
  content.root.rotation.x = -Math.PI / 2;
  world.add(content.root);

  let drag = null, rotY = 0, auto = true;
  renderer.domElement.addEventListener('pointerdown', (e) => { drag = e.clientX; auto = false; });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointermove', (e) => {
    if (drag === null) return;
    rotY += (e.clientX - drag) * 0.01;
    drag = e.clientX;
  });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    placeCamera();
    renderer.setSize(innerWidth, innerHeight);
  });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    if (auto) rotY = Math.sin(t * 0.4) * 0.5;
    world.rotation.y = rotY;
    content.update(t);
    renderer.render(scene, camera);
  });
}

$('btnAR').onclick = startAR;
$('btnPreview').onclick = () => startPreview(false);
if (params.get('mode') === 'preview') startPreview(false);
