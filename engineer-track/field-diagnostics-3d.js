/* Illustrative parts only; no field settings, switching simulation, or acceptance calculation. */
(() => {
  'use strict';
  let library;
  const loadThree = () => {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (!library) library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/three.min.js';
      script.onload = () => window.THREE ? resolve(window.THREE) : reject(new Error('3D unavailable'));
      script.onerror = () => reject(new Error('3D unavailable'));
      document.head.append(script);
    });
    return library;
  };
  const colors = { frame:0x6480a1, winding:0xf1a358, core:0x9bc0db, bushing:0x43ccbc, drive:0xc4a0ff, tank:0x355471 };
  const build = (T, type) => {
    const model = new T.Group();
    const paint = (color, opacity=1) => new T.MeshStandardMaterial({color,opacity,transparent:opacity<1,roughness:0.65,depthWrite:opacity===1});
    const mesh = (geo,color,x,y,z,opacity) => {const o=new T.Mesh(geo,paint(color,opacity));o.position.set(x,y,z); model.add(o);return o;};
    const box = (w,h,d,c,x,y,z,a) => mesh(new T.BoxGeometry(w,h,d),c,x,y,z,a);
    const cyl = (r,h,c,x,y,z,a) => mesh(new T.CylinderGeometry(r,r,h,16),c,x,y,z,a);
    const ring = (r,t,c,x,y,z) => {const o=mesh(new T.TorusGeometry(r,t,4,16),c,x,y,z);o.rotation.x=Math.PI/2;return o;};
    const line = (a,b,r,c) => {
      const u=new T.Vector3(...a),v=new T.Vector3(...b),d=new T.Vector3().subVectors(v,u),m=u.clone().add(v).multiplyScalar(.5);
      const o=cyl(r,d.length(),c,m.x,m.y,m.z);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    };
    if (type === 'transformer') {
      box(5.5,.3,3.05,colors.tank,0,-1.65,0);
      box(5.5,2.75,.13,colors.tank,0,-.15,-1.49,.45);
      box(.13,2.75,3.05,colors.tank,-2.69,-.15,0,.45);
      box(5.5,.16,3.05,colors.tank,0,1.24,0,.26);
      [-1.42,0,1.42].forEach((x) => {
        box(.31,2.1,.32,colors.core,x,-.17,0);
        for(let i=0;i<10;i++) ring(.48,.076,colors.winding,x,-.95+i*.159,0);
        cyl(.119,.85,colors.bushing,x,1.84,-.1);
        for(let i=0;i<5;i++) cyl(.226-i*.011,.075,colors.bushing,x,1.54+i*.14,-.1);
        line([x,.7,0],[x,1.48,-.1],.045,colors.bushing);
      });
      [-1.27,.79].forEach(y=>box(3.3,.24,.32,colors.core,0,y,0));
      box(.62,.9,.57,colors.drive,2.43,.57,.67);
      line([1.75,.62,0],[2.39,.62,.63],.05,colors.drive);
    } else {
      box(3.9,.27,2.55,colors.frame,0,-1.05,0);
      cyl(1.01,.12,colors.frame,-.4,-.6,0);
      cyl(.12,1.62,colors.core,-.4,.06,0);
      for(let i=0;i<8;i++){
        const a=(i/8)*Math.PI*2;
        cyl(.09,.24,colors.bushing,-.4+Math.cos(a)*.77,-.37,Math.sin(a)*.77);
      }
      box(.83,.17,.17,colors.winding,-.06,-.22,0);
      cyl(.33,.72,colors.drive,.95,.13,.53);
      cyl(.37,.12,colors.drive,.95,.51,.53);
      box(.72,.68,.58,colors.drive,.92,-.54,-.65);
      line([-.4,.69,0],[.92,.69,-.65],.073,colors.core);
      line([.92,.69,-.65],[.92,-.2,-.65],.073,colors.core);
    }
    return model;
  };
  // Project the actual 3D meshes into Canvas 2D. This educational cutaway does
  // not require WebGL, a GPU, a render loop or device-specific drivers.
  const renderer2D = (T, root, camera) => {
    const canvas=document.createElement('canvas'), g=canvas.getContext('2d');
    if(!g) throw new Error('Canvas unavailable');
    const parts=root.children.map(part=>({
      part, vertices:part.geometry.attributes.position, idx:part.geometry.index.array,
      rgb:[part.material.color.r,part.material.color.g,part.material.color.b].map(c=>c*255),
      opacity:part.material.opacity
    }));
    const light=new T.Vector3(.36,.68,.65).normalize();
    const v=new T.Vector3(), ab=new T.Vector3(), ac=new T.Vector3(), norm=new T.Vector3();
    let width=1,height=1,ratio=1;
    function size(w,h) {
      width=w;height=h;ratio=Math.min(window.devicePixelRatio || 1,1.5);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      g.setTransform(ratio,0,0,ratio,0,0);
    }
    function draw() {
      g.fillStyle='#102238';g.fillRect(0,0,width,height);
      root.updateWorldMatrix(true,true);camera.updateMatrixWorld();
      const faces=[];
      for(const {part,vertices,idx,rgb,opacity} of parts) {
        const world=[],screen=[];
        for(let i=0;i<vertices.count;i++) {
          v.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
          world[i]=v.clone();
          v.project(camera);
          screen[i]=[(v.x*.5+.5)*width,(.5-v.y*.5)*height,v.z];
        }
        for(let i=0;i<idx.length;i+=3) {
          const a=idx[i],b=idx[i+1],c=idx[i+2];
          norm.crossVectors(ab.subVectors(world[b],world[a]),ac.subVectors(world[c],world[a]));
          if(norm.dot(v.subVectors(camera.position,world[a]))<=0) continue;
          const l=.56+.44*Math.max(0,norm.normalize().dot(light));
          const shape=[screen[a],screen[b],screen[c]];
          faces.push({shape, z:(shape[0][2]+shape[1][2]+shape[2][2])/3, fill:'rgba('+rgb.map(c=>Math.round(c*l)).join(',')+','+opacity+')', opacity});
        }
      }
      faces.sort((a,b)=>b.z-a.z);
      for(const {shape,fill,opacity} of faces) {
        g.beginPath();g.moveTo(shape[0][0],shape[0][1]);g.lineTo(shape[1][0],shape[1][1]);g.lineTo(shape[2][0],shape[2][1]);g.closePath();
        g.fillStyle=fill;g.fill();
        // Stroke only the opaque faces to minimize antialias seams.
        if(opacity===1){g.strokeStyle=fill;g.lineWidth=.6;g.stroke();}
      }
    }
    return {canvas,size,draw};
  };
  for (const item of document.querySelectorAll('[data-diagnostic-3d]')) {
    const start = item.querySelector('[data-start]'), status = item.querySelector('[data-status]');
    const stage = item.querySelector('[data-stage]'), controls = item.querySelector('[data-controls]');
    const range = item.querySelector('[data-altitude]');
    if (!start || !status || !stage || !controls || !range) continue;
    start.hidden = false;
    start.addEventListener('click', async () => {
      start.disabled = true;
      status.textContent = 'Loading 3D view…';
      try {
        const T = await loadThree();
        const model = build(T,item.getAttribute('data-diagnostic-3d'));
        const camera = new T.PerspectiveCamera(42,1,.1,80);
        camera.position.set(0,.65,item.getAttribute('data-diagnostic-3d')==='transformer'?9.2:7.3);
        camera.lookAt(0,-.07,0);
        const initial = { x:.35,y:-.55 };
        model.rotation.set(initial.x,initial.y,0);
        const renderer=renderer2D(T,model,camera);
        let pending=false;
        const draw=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;renderer.draw();});};
        const resize = () => {
          const w = Math.max(1,stage.clientWidth), h = Math.max(1,stage.clientHeight);
          renderer.size(w,h); camera.aspect=w/h;camera.updateProjectionMatrix();draw();
        };
        stage.hidden = false;
        stage.append(renderer.canvas);
        renderer.canvas.setAttribute('aria-hidden','true');
        if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
        const rotate = (delta) => {model.rotation.y+=delta;draw();};
        controls.querySelector('[data-left]').onclick = () => rotate(-Math.PI/12);
        controls.querySelector('[data-right]').onclick = () => rotate(Math.PI/12);
        controls.querySelector('[data-reset]').onclick = () => {model.rotation.set(initial.x,initial.y,0);range.value='20';draw();};
        range.oninput = () => {model.rotation.x=Number(range.value)*Math.PI/180;draw();};
        let anchor;
        stage.addEventListener('pointerdown',e=>{if(e.button!==0)return; anchor=e.clientX;stage.setPointerCapture(e.pointerId);});
        stage.addEventListener('pointermove',e=>{if(anchor===undefined)return;rotate((e.clientX-anchor)*.011);anchor=e.clientX;});
        ['pointerup','pointercancel','lostpointercapture'].forEach(t=>stage.addEventListener(t,()=>{anchor=undefined;}));
        resize(); controls.hidden=false; start.hidden=true;
        status.textContent='3D ready. Drag sideways or use the rotate buttons. The component key is below.';
        controls.querySelector('[data-left]').focus();
      } catch {
        stage.hidden=true; controls.hidden=true;
        status.textContent='3D is unavailable on this device. Use the component key below.';
      }
    },{once:true});
  }
})();
