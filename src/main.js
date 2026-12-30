import * as THREE from 'three';

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc6d2);
scene.fog = new THREE.Fog(0x9fc6d2, 115, 520);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 900);
camera.position.set(0, 6, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.domElement.className = 'webgl';
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8f2ff, 0x536052, 2.0));
const sun = new THREE.DirectionalLight(0xffe2b8, 3.0);
sun.position.set(-90, 150, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);

const mat = (color, roughness=0.85, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const groundMat = mat(0x8b9886), roadMat = mat(0x252b30), sidewalkMat = mat(0xb5b2a6);
const whiteMat = mat(0xe8e5d8), glassMat = new THREE.MeshStandardMaterial({color:0x6b9ba6, roughness:0.22, metalness:0.35});
const buildingMats = [0xc9b9a3,0xb7c1bd,0xd7cbb8,0x9faeb0,0xd0b3a1,0xb8b0a0].map(c=>mat(c));
const greenMat = mat(0x315d43), trunkMat = mat(0x75543b);
const boxGeo = new THREE.BoxGeometry(1,1,1);

function box(parent, x,y,z, sx,sy,sz, material, cast=true) {
  const m = new THREE.Mesh(boxGeo, material);
  m.position.set(x,y,z); m.scale.set(sx,sy,sz);
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000,1000), groundMat);
ground.rotation.x = -Math.PI/2; ground.position.y=-0.12; ground.receiveShadow=true; scene.add(ground);

// Coastal water to the east of the playable district.
const water = new THREE.Mesh(new THREE.PlaneGeometry(650,650), new THREE.MeshStandardMaterial({color:0x267f91,roughness:0.28,metalness:0.12}));
water.rotation.x=-Math.PI/2; water.position.set(310,-0.22,0); scene.add(water);

const roadLines = [];
function roadX(x,z,length) {
  box(scene,x,0.015,z, length,0.035,15,roadMat,false);
  box(scene,x,0.03,z-8.3,length,0.18,1.6,sidewalkMat,false);
  box(scene,x,0.03,z+8.3,length,0.18,1.6,sidewalkMat,false);
  for(let a=x-length/2+5;a<x+length/2;a+=12) box(scene,a,0.04,z,5,0.025,0.16,whiteMat,false);
}
function roadZ(x,z,length) {
  box(scene,x,0.015,z,15,0.035,length,roadMat,false);
  box(scene,x-8.3,0.03,z,1.6,0.18,length,sidewalkMat,false);
  box(scene,x+8.3,0.03,z,1.6,0.18,length,sidewalkMat,false);
  for(let a=z-length/2+5;a<z+length/2;a+=12) box(scene,x,0.04,a,0.16,0.025,5,whiteMat,false);
}
roadX(0,0,330); roadX(0,78,330); roadX(0,-78,330);
roadZ(-100,0,250); roadZ(-25,0,250); roadZ(50,0,250); roadZ(125,0,250);
roadX(0,150,330);

// City blocks with varied low-rise buildings and storefronts.
let seed=92341;
function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function makeBuilding(x,z,w,d,h,index){
  const group=new THREE.Group(); group.position.set(x,0,z); scene.add(group);
  const body=box(group,0,h/2,0,w,h,d,buildingMats[index%buildingMats.length]);
  const roof=box(group,0,h+0.25,0,w+0.5,0.5,d+0.5,mat(0x6e7471));
  // Recessed-looking window bands on the street-facing side.
  const floors=Math.max(2,Math.floor(h/3.3));
  for(let f=0;f<floors;f++){
    const yy=2.1+f*3.0;
    for(let xx=-w/2+1.5;xx<w/2-0.8;xx+=2.8){
      box(group,xx,yy,d/2+0.035,1.55,1.25,0.08,glassMat,false);
      box(group,xx,yy-0.75,d/2+0.09,1.7,0.12,0.15,whiteMat,false);
    }
  }
  // Shopfront strip for street-level buildings.
  if(h<14){
    box(group,0,1.55,d/2+0.12,w*0.72,1.7,0.12,glassMat,false);
    box(group,0,3.0,d/2+0.2,w*0.78,0.22,0.28,mat([0x1d5258,0x704c39,0x344b63][index%3]),false);
  }
  return group;
}
const blocks=[[-62,-39],[-62,39],[12,-39],[12,39],[87,-39],[87,39],[-137,-39],[-137,39]];
for(const [bx,bz] of blocks){
  for(let i=0;i<5;i++){
    const w=12+rand()*12, d=12+rand()*12, h=8+rand()*23;
    const x=bx+(i%3)*17-15, z=bz+(i>2?13:-7);
    makeBuilding(x,z,w,d,h,Math.floor(rand()*buildingMats.length));
  }
}

// Palms, planters and simple street lamps.
function palm(x,z,scale=1){
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.24*scale,.38*scale,5.5*scale,7),trunkMat);
  trunk.position.y=2.75*scale;trunk.castShadow=true;g.add(trunk);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(.42*scale,4.2*scale,5),greenMat);
    leaf.position.set(Math.cos(a)*1.45*scale,5.2*scale,Math.sin(a)*1.45*scale);
    leaf.rotation.z=-Math.cos(a)*0.85;leaf.rotation.x=Math.sin(a)*0.85;leaf.castShadow=true;g.add(leaf);
  }
}
function lamp(x,z){
  const pole= new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,6,8),mat(0x343d42));
  pole.position.set(x,3,z);scene.add(pole);
  const arm=box(scene,x+.7,5.8,z,1.5,.12,.16,mat(0x343d42));
  const bulb=new THREE.Mesh(new THREE.BoxGeometry(.65,.18,.38),new THREE.MeshBasicMaterial({color:0xffe6b2}));
  bulb.position.set(x+1.25,5.65,z);scene.add(bulb);
}
for(let x=-145;x<160;x+=24){palm(x,-10,0.9);palm(x,91,0.85);}
for(let z=-115;z<130;z+=32){palm(143,z,0.95);lamp(60,z);}

// Beach strip and promenade.
box(scene,235,-0.03,0,95,.15,500,mat(0xd9c49a),false);
box(scene,188,0.02,0,4,.25,500,mat(0xc2b69c),false);
for(let z=-220;z<240;z+=20)palm(197,z,1.0);

// Player character: stylized placeholder body, ready to be replaced with a detailed model.
const player=new THREE.Group();scene.add(player);
const skin=mat(0xc58d68), shirt=mat(0x243b48), pants=mat(0x242a32), shoes=mat(0x15191c);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,5,10),shirt);torso.position.y=1.55;torso.castShadow=true;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),skin);head.position.y=2.55;head.castShadow=true;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,16,8,0,Math.PI*2,0,Math.PI/2),mat(0x28201d));hair.position.y=2.7;player.add(hair);
for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.7,4,8),pants);leg.position.set(side*.23,.55,0);leg.castShadow=true;player.add(leg);
  const foot=box(player,side*.23,.14,-.12,.34,.2,.55,shoes);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.68,4,8),skin);arm.position.set(side*.62,1.65,0);arm.rotation.z=side*-.12;player.add(arm);
}
player.position.set(-5,0,24);

const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;});
addEventListener('keyup',e=>{keys[e.code]=false;});
renderer.domElement.addEventListener('click',()=>renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange',()=>{
  const locked=document.pointerLockElement===renderer.domElement;
  document.body.classList.toggle('locked',locked);
  document.querySelector('#status').textContent=locked?'MOUSE LOOK ACTIVE':'CLICK ANYWHERE TO ENTER';
});
let yaw=0,pitch=-0.12;
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement!==renderer.domElement)return;
  yaw-=e.movementX*0.0022;
  pitch=THREE.MathUtils.clamp(pitch-e.movementY*0.0016,-0.45,0.35);
});

const clock=new THREE.Clock();
const desiredCam=new THREE.Vector3();
const lookAt=new THREE.Vector3();
function drawMap(){
  const c=document.querySelector('#minimap'),ctx=c.getContext('2d');
  ctx.clearRect(0,0,180,180);ctx.fillStyle='#0d2831';ctx.fillRect(0,0,180,180);
  ctx.fillStyle='#267f91';ctx.fillRect(139,0,41,180);
  ctx.strokeStyle='#65777a';ctx.lineWidth=8;
  for(const y of [22,68,112,158]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(180,y);ctx.stroke();}
  for(const x of [18,58,98,136]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,180);ctx.stroke();}
  ctx.fillStyle='#f1e6ca';ctx.beginPath();ctx.arc(90,90,4,0,Math.PI*2);ctx.fill();
  const px=90+player.position.x*.42,pz=90+player.position.z*.42;
  ctx.save();ctx.translate(px,pz);ctx.rotate(-yaw);ctx.fillStyle='#63f2e8';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
  const strafe=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const moving=forward!==0||strafe!==0;
  const speed=keys.ShiftLeft||keys.ShiftRight?13:8;
  if(moving){
    const dir=new THREE.Vector3(strafe,0,-forward).normalize();
    dir.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    player.position.addScaledVector(dir,speed*dt);
    player.rotation.y=Math.atan2(-dir.x,-dir.z);
  }
  player.position.x=THREE.MathUtils.clamp(player.position.x,-175,220);
  player.position.z=THREE.MathUtils.clamp(player.position.z,-235,235);
  desiredCam.set(
    player.position.x+Math.sin(yaw)*9,
    player.position.y+5.2+pitch*5,
    player.position.z+Math.cos(yaw)*9
  );
  camera.position.lerp(desiredCam,1-Math.pow(.001,dt));
  lookAt.set(player.position.x,1.7,player.position.z);
  camera.lookAt(lookAt);
  drawMap();
  renderer.render(scene,camera);
}
setTimeout(()=>{const l=document.querySelector('#loading');l.style.opacity='0';setTimeout(()=>l.remove(),750);},1500);
animate();

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
});
