import * as THREE from "three";

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bbbd0);
scene.fog = new THREE.FogExp2(0x9bbbd0, 0.0022);

const camera = new THREE.PerspectiveCamera(66, innerWidth/innerHeight, .1, 900);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdcecff, 0x59634f, 1.65));
const sun = new THREE.DirectionalLight(0xffedcf, 3.1);
sun.position.set(-75,110,45);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-120; sun.shadow.camera.right=120;
sun.shadow.camera.top=120; sun.shadow.camera.bottom=-120;
sun.shadow.bias=-0.00025;
scene.add(sun);

const mat = (color, roughness=.85, metalness=0) =>
  new THREE.MeshStandardMaterial({color,roughness,metalness});
const groundMat=mat(0x526b4a);
const roadMat=mat(0x252a2e,.95);
const sidewalkMat=mat(0x777b7c);
const lineMat=mat(0xe8dfb8,.8);
const glassMat=new THREE.MeshPhysicalMaterial({color:0x6c9ba9,roughness:.22,metalness:.25,transparent:true,opacity:.72});
const world = new THREE.Group(); scene.add(world);

function box(parent,w,h,d,material,x,y,z,cast=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
}
box(world,520,.5,520,groundMat,0,-.35,0,false);

// A connected grid of roads, sidewalks and lane markings.
for(let n=-240;n<=240;n+=60){
 box(world,13,.12,520,roadMat,n,.0,0,false);
 box(world,520,.12,13,roadMat,0,.01,n,false);
 box(world,17,.18,520,sidewalkMat,n+15,.03,0,false);
 box(world,17,.18,520,sidewalkMat,n-15,.03,0,false);
 box(world,520,.18,17,sidewalkMat,0,.03,n+15,false);
 box(world,520,.18,17,sidewalkMat,0,.03,n-15,false);
 for(let p=-240;p<240;p+=13){
   box(world,.16,.025,5.5,lineMat,n,.08,p,false);
   box(world,5.5,.025,.16,lineMat,p,.08,n,false);
 }
}

// Procedural building facades with repeated window panels.
const buildingColors=[0x8c8b83,0x777f84,0xb1a18a,0x65737a,0x9b9990,0x6e7770];
function makeBuilding(x,z,w,d,h,seed){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const baseMat=mat(buildingColors[seed%buildingColors.length],.9);
 box(g,w,h,d,baseMat,0,h/2,0);
 const floors=Math.max(2,Math.floor(h/3.4));
 const cols=Math.max(2,Math.floor(w/2.8));
 for(let f=0;f<floors;f++) for(let c=0;c<cols;c++){
   const wx=-w/2+(c+.5)*w/cols;
   const wy=2+f*(h-3)/floors;
   if(wy>h-1) continue;
   box(g,w/cols*.48,1.35,.045,glassMat,wx,wy,d/2+.025,false);
   box(g,w/cols*.48,1.35,.045,glassMat,wx,wy,-d/2-.025,false);
   box(g,.045,1.35,d/cols*.48,glassMat,w/2+.025,wy,-d/2+(c+.5)*d/cols,false);
   box(g,.045,1.35,d/cols*.48,glassMat,-w/2-.025,wy,-d/2+(c+.5)*d/cols,false);
 }
 // roof parapet
 const parapet=mat(0x555b5e);
 box(g,w,.65,.35,parapet,0,h+.25,d/2,false);
 box(g,w,.65,.35,parapet,0,h+.25,-d/2,false);
 box(g,.35,.65,d,parapet,w/2,h+.25,0,false);
 box(g,.35,.65,d,parapet,-w/2,h+.25,0,false);
}
let seed=0;
for(let x=-210;x<=210;x+=60) for(let z=-210;z<=210;z+=60){
 if(Math.abs(x)<35||Math.abs(z)<35) continue;
 const w=24+(seed*7%13), d=22+(seed*11%12), h=18+(seed*17%65);
 makeBuilding(x+(seed%3)*3,z+(seed%2)*4,w,d,h,seed++);
}

// Trees, lamp posts and street furniture.
const trunkMat=mat(0x60452d),leafMat=mat(0x315d3d);
function tree(x,z){
 const t=new THREE.Group();t.position.set(x,0,z);world.add(t);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,3,8),trunkMat);trunk.position.y=1.5;trunk.castShadow=true;t.add(trunk);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.0,1),leafMat);crown.position.y=4; crown.castShadow=true;t.add(crown);
}
function lamp(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const dark=mat(0x252b2e,.5,.55);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,6,8),dark);pole.position.y=3;g.add(pole);
 box(g,1.2,.12,.25,dark,.55,5.9,0);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),new THREE.MeshBasicMaterial({color:0xffedb0}));bulb.position.set(1.05,5.75,0);g.add(bulb);
}
for(let k=-210;k<=210;k+=30){
 if(Math.abs(k)<20)continue;
 tree(k,9);tree(k,-9);lamp(k+7,7);lamp(-7,k+7);
}

// Player character with a less primitive silhouette.
const player=new THREE.Group();scene.add(player);player.position.set(0,0,3);
const skin=mat(0xb77c57),jacket=mat(0x273b50),pants=mat(0x20252c),shoe=mat(0x101316);
const torso= new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,5,10),jacket);torso.position.y=1.35;torso.castShadow=true;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),skin);head.position.y=2.15;head.castShadow=true;player.add(head);
for(const x of [-.2,.2]){
 const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.62,4,8),pants);leg.position.set(x,.55,0);leg.castShadow=true;player.add(leg);
 const foot=box(player,.28,.16,.48,shoe,x,.13,-.08);
 const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.62,4,8),jacket);arm.position.set(x*2,1.38,0);arm.rotation.z=x>0?-.12:.12;player.add(arm);
}

// Drivable car with body, windows, bumpers, lights and wheels.
const car=new THREE.Group();scene.add(car);car.position.set(9,0,8);
const carPaint=new THREE.MeshPhysicalMaterial({color:0x9f2923,metalness:.72,roughness:.28,clearcoat:1,clearcoatRoughness:.18});
const rubber=mat(0x101214),rim=mat(0x9da6aa,.3,.85),chrome=mat(0x9ca4a7,.25,.8);
box(car,2.25,.65,4.25,carPaint,0,.85,0);
box(car,1.85,.72,2.15,glassMat,0,1.48,-.15);
box(car,2.28,.18,4.15,chrome,0,.5,0);
for(const x of [-1.17,1.17])for(const z of [-1.35,1.35]){
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,20),rubber);
 wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);wheel.castShadow=true;car.add(wheel);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.3,16),rim);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub);
}
for(const x of [-.72,.72]){
 const light=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.06),new THREE.MeshBasicMaterial({color:0xfff1c9}));
 light.position.set(x,.95,2.16);car.add(light);
 const rear=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.06),new THREE.MeshBasicMaterial({color:0xb51e19}));
 rear.position.set(x,.95,-2.16);car.add(rear);
}
const playerStart=player.position.clone();
let driving=false, yaw=0, camYaw=0, camPitch=.22, velocity=0;
const keys={};let joyX=0,joyY=0,sprinting=false,lookTouch=false,lastTouchX=0;
let lastAction=0;
const toast=msg=>{const t=$("toast");t.textContent=msg;t.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.opacity=0,1500)};
function toggleCar(){
 const now=performance.now();if(now-lastAction<350)return;lastAction=now;
 if(!driving && player.position.distanceTo(car.position)<5){driving=true;player.visible=false;$("mode").textContent="DRIVING";toast("Vehicle entered");}
 else if(driving){driving=false;player.visible=true;player.position.copy(car.position);player.position.x+=2.8;$("mode").textContent="ON FOOT";toast("Vehicle exited");}
 else toast("Move closer to the car");
}
$("actionButton").addEventListener("pointerdown",e=>{e.preventDefault();toggleCar()});
$("sprintButton").addEventListener("pointerdown",e=>{e.preventDefault();sprinting=true});
["pointerup","pointercancel","pointerleave"].forEach(ev=>$("sprintButton").addEventListener(ev,()=>sprinting=false));
document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;
 if(e.key.toLowerCase()==="e")toggleCar();
});
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
$("startButton").addEventListener("click",()=>{
 $("startScreen").style.display="none";
 if(matchMedia("(pointer:fine)").matches) renderer.domElement.requestPointerLock?.();
});
renderer.domElement.addEventListener("click",()=>{
 if($("startScreen").style.display==="none"&&matchMedia("(pointer:fine)").matches)
 renderer.domElement.requestPointerLock?.();
});
document.addEventListener("mousemove",e=>{
 if(document.pointerLockElement===renderer.domElement){camYaw-=e.movementX*.002;camPitch=THREE.MathUtils.clamp(camPitch-e.movementY*.0015,-.05,.75);}
});
const stickArea=$("stickArea"),stick=$("stick");
let stickPointer=null;
stickArea.addEventListener("pointerdown",e=>{stickPointer=e.pointerId;stickArea.setPointerCapture(e.pointerId);moveStick(e)});
stickArea.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer)moveStick(e)});
function moveStick(e){
 const r=stickArea.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=e.clientX-cx,dy=e.clientY-cy;const max=42,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max}
 stick.style.transform=`translate(${dx}px,${dy}px)`;joyX=dx/max;joyY=dy/max;
}
function resetStick(){stickPointer=null;joyX=0;joyY=0;stick.style.transform="translate(0,0)"}
["pointerup","pointercancel"].forEach(ev=>stickArea.addEventListener(ev,resetStick));
$("lookButton").addEventListener("pointerdown",e=>{lookTouch=true;lastTouchX=e.clientX;$("lookButton").setPointerCapture(e.pointerId)});
$("lookButton").addEventListener("pointermove",e=>{if(lookTouch){camYaw-=(e.clientX-lastTouchX)*.012;lastTouchX=e.clientX}});
["pointerup","pointercancel"].forEach(ev=>$("lookButton").addEventListener(ev,()=>lookTouch=false));

function gamepadInput(){
 const pads=navigator.getGamepads?navigator.getGamepads():[];
 let pad=null;for(const p of pads)if(p){pad=p;break}
 if(pad){
  $("gamepadStatus").textContent="CONTROLLER: CONNECTED";
  const dead=v=>Math.abs(v)<.14?0:v;
  const lx=dead(pad.axes[0]||0),ly=dead(pad.axes[1]||0);
  joyX=lx;joyY=ly;
  if(Math.abs(dead(pad.axes[2]||0))>.1)camYaw-=dead(pad.axes[2])*.045;
  if(Math.abs(dead(pad.axes[3]||0))>.1)camPitch=THREE.MathUtils.clamp(camPitch+dead(pad.axes[3])*.025,-.05,.75);
  if(pad.buttons[0]?.pressed)sprinting=true;else if(!keys.shift)sprinting=false;
  if(pad.buttons[2]?.pressed&&!gamepadInput.actionHeld){toggleCar();gamepadInput.actionHeld=true}
  if(!pad.buttons[2]?.pressed)gamepadInput.actionHeld=false;
 }else $("gamepadStatus").textContent="CONTROLLER: NOT CONNECTED";
}
window.addEventListener("gamepadconnected",()=>toast("Controller connected"));
window.addEventListener("gamepaddisconnected",()=>toast("Controller disconnected"));

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 gamepadInput();
 const forward=-(keys.w||keys.arrowup?1:0)+(keys.s||keys.arrowdown?1:0)+joyY;
 const strafe=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX;
 const active=driving?car:player;
 if(driving){
   if(Math.abs(forward)>.04)velocity=THREE.MathUtils.damp(velocity,forward*(sprinting?27:18),2.4,dt);
   else velocity=THREE.MathUtils.damp(velocity,0,2.8,dt);
   yaw-=strafe*dt*1.8*Math.sign(Math.abs(velocity)<.2?1:velocity);
   car.rotation.y=yaw;
   car.position.x-=Math.sin(yaw)*velocity*dt;
   car.position.z-=Math.cos(yaw)*velocity*dt;
 }else{
   const moveSpeed=sprinting||keys.shift?9:5.2;
   const direction=new THREE.Vector3(strafe,0,forward);
   if(direction.length()>1)direction.normalize();
   const worldDir=new THREE.Vector3(
     direction.x*Math.cos(camYaw)-direction.z*Math.sin(camYaw),
     0,
     direction.x*Math.sin(camYaw)+direction.z*Math.cos(camYaw)
   );
   player.position.addScaledVector(worldDir,moveSpeed*dt);
   if(worldDir.lengthSq()>.001){yaw=Math.atan2(-worldDir.x,-worldDir.z);player.rotation.y=yaw}
 }
 active.position.x=THREE.MathUtils.clamp(active.position.x,-245,245);
 active.position.z=THREE.MathUtils.clamp(active.position.z,-245,245);
 const focus=active.position;
 const distance=driving?11:7.5;
 const desired=new THREE.Vector3(
  focus.x+Math.sin(camYaw)*distance,
  focus.y+(driving?4.5:3.6)+camPitch*4,
  focus.z+Math.cos(camYaw)*distance
 );
 camera.position.lerp(desired,1-Math.exp(-5*dt));
 camera.lookAt(focus.x,focus.y+(driving?1.1:1.45),focus.z);
 renderer.render(scene,camera);
}
window.addEventListener("resize",()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
});
animate();
