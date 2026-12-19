import * as THREE from "three";

export function PremiumLabPage() {
    return `
    <section class="premium-lab-page">
      <header class="premium-lab-topbar">
        <div><span class="premium-kicker">SCILAB / IMMERSIVE EXPERIENCE</span><h1>Premium Science Laboratory</h1><p>Explore the room, collect equipment and prepare your experiment.</p></div>
        <button class="premium-exit" data-page="biology">Exit laboratory</button>
      </header>
      <div class="premium-game-shell">
        <div class="premium-scene-wrap">
          <div id="premium-lab-scene" class="premium-scene"></div>
          <div class="premium-hud"><span class="premium-live-dot"></span> LAB ONLINE <span id="premium-position">POSITION · 0, 0</span></div>
          <div class="premium-crosshair">+</div>
          <div class="premium-help">W A S D · MOVE &nbsp; | &nbsp; MOUSE · LOOK &nbsp; | &nbsp; CLICK ITEM · PICK / PLACE</div>
          <div id="premium-toast" class="premium-toast">Click an item on the shelf to pick it up.</div>
        </div>
        <aside class="premium-inventory-panel">
          <div class="premium-panel-heading"><span>YOUR WORKSPACE</span><strong id="premium-item-count">0 ITEMS</strong></div>
          <div id="premium-inventory" class="premium-inventory"><div class="premium-empty">Your table is empty.<br/>Pick equipment from the cabinets.</div></div>
          <div class="premium-instructions"><b>How to play</b><p>1. Move close to a cabinet.</p><p>2. Click a visible piece of equipment.</p><p>3. Click the workbench to place it.</p><p>4. Click a placed item to return it.</p></div>
          <button id="premium-reset" class="premium-reset">Reset equipment</button>
        </aside>
      </div>
    </section>`;
}

export function initPremiumLab() {
    const host = document.getElementById('premium-lab-scene');
    if (!host) return () => {};
    let cancelled = false;
    let innerCleanup = null;
    const credentials = (() => {
      try { return JSON.parse(sessionStorage.getItem('scilabSchoolCredentials') || 'null'); }
      catch { return null; }
    })();
    const showLocked = (message) => {
      if (cancelled) return;
      host.innerHTML = `<div class="premium-access-lock"><div class="premium-lock-icon">🔒</div><h2>School Premium access required</h2><p>${message}</p><a href="#school">Go to School Portal</a></div>`;
    };
    if (!credentials?.schoolId || !credentials?.accessKey) {
      showLocked('Sign in with your school account and check its licence status to unlock the Premium laboratory.');
      return () => { cancelled = true; };
    }
    fetch('/api/schools/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    }).then(async (response) => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not verify school licence.');
      if (cancelled) return;
      if (result.status !== 'premium') {
        sessionStorage.removeItem('scilabSchoolCredentials');
        showLocked('Your school currently has Free access. Premium opens after the monthly payment is verified by SciLab administration.');
        return;
      }
      innerCleanup = startPremiumLab();
    }).catch((error) => showLocked(`${error.message} Please check your school licence from the School Portal.`));
    return () => { cancelled = true; innerCleanup?.(); };
}

function startPremiumLab() {
    const host = document.getElementById('premium-lab-scene');
    if (!host) return () => {};
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101923);
    scene.fog = new THREE.Fog(0x101923, 14, 34);
    const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 100);
    camera.position.set(0, 1.65, 7.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xc8e4ff, 0x25303a, 2.0));
    const key = new THREE.DirectionalLight(0xfff0d5, 3.0);
    key.position.set(-5, 9, 5); key.castShadow = true; key.shadow.mapSize.set(2048,2048); scene.add(key);
    const fill = new THREE.PointLight(0x4da9ff, 42, 18); fill.position.set(5, 4, -3); scene.add(fill);

    const mat = (color, roughness=0.72, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
    const floorMat=mat(0x34414b), wallMat=mat(0x9baab4), dark=mat(0x17232d), cabinetMat=mat(0x263744), steel=mat(0x71818b,0.3,0.75), wood=mat(0x765b43), glass=new THREE.MeshPhysicalMaterial({color:0xa7d9e8, transparent:true, opacity:0.34, roughness:0.08, metalness:0.05, transmission:0.45}), liquid=new THREE.MeshStandardMaterial({color:0x36b8d8, transparent:true, opacity:0.8});
    function box(w,h,d,material,x,y,z,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;}
    box(20,.25,20,floorMat,0,-.15,0); box(20,7,.25,wallMat,0,3.35,-7.7); box(.25,7,15,wallMat,-9.9,3.35,0); box(.25,7,15,wallMat,9.9,3.35,0);
    // Ceiling light panels
    for(const x of [-5,0,5]) { const panel=box(2.3,.08,.75,mat(0xdceeff,.25),x,6.65,-1,false); const lamp=new THREE.PointLight(0xd8edff,22,9);lamp.position.set(x,6.2,-1);scene.add(lamp); }
    // Cabinets along the rear wall with open shelves
    const cabinetX=[-6.1,-2.1,2.1,6.1];
    for(const x of cabinetX){
      box(3.35,3.55,.48,cabinetMat,x,2.05,-7.25);
      for(const y of [.55,1.65,2.75,3.55]) box(3.2,.09,.55,steel,x,y,-6.9);
      for(const dx of [-1.58,1.58]) box(.08,3.5,.55,steel,x+dx,2.05,-6.9);
      // cabinet label plate
      box(1.5,.22,.035,mat(0x1c2d39),x,4.0,-6.94,false);
    }
    // Main workbench
    box(8.2,.22,2.3,wood,0,1.05,-1.4); box(8,.12,2.1,mat(0xb28a62),0,1.2,-1.4);
    for(const x of [-3.65,3.65]) for(const z of [-2.25,-.55]) box(.18,1.05,.18,steel,x,.5,z);
    // Side benches and stools
    box(2.2,.18,1.1,wood,-7.5,1.05,1.1); box(2.2,.18,1.1,wood,7.5,1.05,1.1);
    // Sink
    box(1.5,.18,1.0,steel,7.3,1.22,-5.5); box(1.1,.08,.65,mat(0x182630),7.3,1.34,-5.5);

    const items=[];
    function addItem(name,kind,x,y,z,scale=1){
      const group=new THREE.Group(); group.position.set(x,y,z); group.userData={name,kind,home:new THREE.Vector3(x,y,z),placed:false}; scene.add(group);
      const g=mat(0xe6edf2,.2,.12), blue=mat(0x48bce0,.18,.25), red=mat(0xd84b52,.25,.15), black=mat(0x17232d,.3,.2);
      if(kind==='flask'||kind==='beaker'){
        const radius=kind==='flask'?.25:.24; const height=kind==='flask'?.5:.42;
        const vessel=new THREE.Mesh(new THREE.CylinderGeometry(radius*.78,radius,height,28,1,true),glass); vessel.position.y=height*.55;group.add(vessel);
        const base=new THREE.Mesh(new THREE.CylinderGeometry(radius*.78,radius*.78,.045,28),glass);base.position.y=.045;group.add(base);
        const fluid=new THREE.Mesh(new THREE.CylinderGeometry(radius*.73,radius*.73,height*.28,24),liquid);fluid.position.y=.17;group.add(fluid);
        if(kind==='flask'){const neck=new THREE.Mesh(new THREE.CylinderGeometry(.085,.12,.28,20),glass);neck.position.y=.88;group.add(neck);}
      } else if(kind==='microscope'){
        const foot=new THREE.Mesh(new THREE.BoxGeometry(.48,.12,.34),black);foot.position.y=.08;group.add(foot);
        const arm=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.62,16),steel);arm.position.set(-.12,.42,0);arm.rotation.z=-.35;group.add(arm);
        const tube=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.38,16),black);tube.position.set(-.3,.7,0);tube.rotation.z=.35;group.add(tube);
        const stage=new THREE.Mesh(new THREE.BoxGeometry(.42,.06,.28),steel);stage.position.set(.05,.35,0);group.add(stage);
        const eyepiece=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.14,16),black);eyepiece.position.set(-.36,.91,0);eyepiece.rotation.z=.35;group.add(eyepiece);
      } else if(kind==='tube'){
        const tube=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.55,18,1,true),glass);tube.position.y=.29;group.add(tube);
        const bottom=new THREE.Mesh(new THREE.SphereGeometry(.07,18,10),glass);bottom.position.y=.02;group.add(bottom);
        const cap=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.07,18),red);cap.position.y=.6;group.add(cap);
      } else if(kind==='burner'){
        const foot=new THREE.Mesh(new THREE.CylinderGeometry(.23,.28,.13,24),steel);foot.position.y=.07;group.add(foot);
        const stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.42,16),black);stem.position.y=.32;group.add(stem);
        const flame=new THREE.Mesh(new THREE.ConeGeometry(.12,.38,18),new THREE.MeshBasicMaterial({color:0x48bfff}));flame.position.y=.72;group.add(flame);
      } else if(kind==='cell'){
        const body=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16),new THREE.MeshPhysicalMaterial({color:0x7bce9b,roughness:.25,transparent:true,opacity:.8}));body.scale.set(1.15,.85,.9);body.position.y=.32;group.add(body);
        const nucleus=new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),mat(0x8057b8,.3));nucleus.position.set(.05,.33,.08);group.add(nucleus);
      }
      group.scale.setScalar(scale); group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); items.push(group); return group;
    }
    const shelfY=[.72,1.82,2.92];
    addItem('Erlenmeyer flask','flask',-7.0,.62,-6.45,1.05); addItem('Beaker','beaker',-5.8,.62,-6.45,1.0); addItem('Test tube','tube',-4.5,1.25,-6.45,1.0); addItem('Microscope','microscope',-2.9,.62,-6.4,.95);
    addItem('Bunsen burner','burner',-.9,.62,-6.4,1); addItem('Cell model','cell',1.2,1.9,-6.4,1); addItem('Test tube','tube',3.1,.62,-6.4,1); addItem('Beaker','beaker',5.2,1.9,-6.4,1); addItem('Flask','flask',7.0,.62,-6.4,1);
    // Visible workbench target area
    const tableZone=new THREE.Mesh(new THREE.BoxGeometry(7.6,.025,1.8),new THREE.MeshBasicMaterial({color:0x2ba8d8,transparent:true,opacity:.1}));tableZone.position.set(0,1.34,-1.4);scene.add(tableZone);

    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2(); let selected=null, yaw=0, pitch=0, dragging=false, lastX=0,lastY=0, running=true; const keys={};
    const toast=document.getElementById('premium-toast'), inventory=document.getElementById('premium-inventory'), count=document.getElementById('premium-item-count');
    function notify(s){if(toast){toast.textContent=s;toast.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('show'),2300);}}
    function updateInventory(){const placed=items.filter(i=>i.userData.placed);count.textContent=`${placed.length} ITEMS`;inventory.innerHTML=placed.length?placed.map(i=>`<div class="premium-inventory-row"><span>🧪</span><b>${i.userData.name}</b><small>ON TABLE</small></div>`).join(''):'<div class="premium-empty">Your table is empty.<br/>Pick equipment from the cabinets.</div>';}
    function resize(){const w=host.clientWidth||900,h=host.clientHeight||560;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
    function setPointer(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);}
    function onClick(e){setPointer(e);const hits=raycaster.intersectObjects(items.flatMap(i=>i.children),true);let found=null;if(hits.length){let o=hits[0].object;while(o.parent&&!o.userData.name)o=o.parent;if(o.userData.name)found=o;}
      if(found){if(found.userData.placed){found.userData.placed=false;found.position.copy(found.userData.home);found.rotation.set(0,0,0);notify(`${found.userData.name} returned to cabinet.`);updateInventory();}else{selected=found;notify(`${found.userData.name} picked up. Click the workbench to place it.`);}return;}
      // Click empty bench to place a currently selected object (if any)
      if(selected){selected.userData.placed=true;selected.position.set(0,1.36,-1.4);selected=null;updateInventory();notify('Equipment placed on the workbench.');}
    }
    function onDown(e){if(e.button===2){dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);}}
    function onMove(e){if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.003));}
    function onUp(){dragging=false;}
    renderer.domElement.addEventListener('click',onClick);renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
    function keydown(e){keys[e.code]=true;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();}function keyup(e){keys[e.code]=false;}window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
    document.getElementById('premium-reset')?.addEventListener('click',()=>{items.forEach(i=>{i.position.copy(i.userData.home);i.rotation.set(0,0,0);i.userData.placed=false;});updateInventory();notify('All equipment returned to the cabinets.');});
    let previous=performance.now();function animate(now){if(!running)return;const dt=Math.min((now-previous)/1000,.05);previous=now;camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const speed=3.2*dt;if(keys.KeyW||keys.ArrowUp)camera.position.addScaledVector(forward,speed);if(keys.KeyS||keys.ArrowDown)camera.position.addScaledVector(forward,-speed);if(keys.KeyA||keys.ArrowLeft)camera.position.addScaledVector(right,-speed);if(keys.KeyD||keys.ArrowRight)camera.position.addScaledVector(right,speed);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-8.8,8.8);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-6.9,6.9);camera.position.y=1.65;if(selected){const hold=new THREE.Vector3(0,-.28,-1.15).applyEuler(camera.rotation);selected.position.copy(camera.position).add(hold);selected.rotation.set(0,0,0);}const pos=document.getElementById('premium-position');if(pos)pos.textContent=`POSITION · ${camera.position.x.toFixed(1)}, ${camera.position.z.toFixed(1)}`;renderer.render(scene,camera);requestAnimationFrame(animate);}const raf=requestAnimationFrame(animate);
    notify('Right-click and drag to look around. Use WASD to move.');
    return ()=>{running=false;cancelAnimationFrame(raf);resizeObserver.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);renderer.domElement.removeEventListener('click',onClick);renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointermove',onMove);renderer.domElement.removeEventListener('pointerup',onUp);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});renderer.dispose();renderer.domElement.remove();};
}
