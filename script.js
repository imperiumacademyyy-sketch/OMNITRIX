const starCanvas=document.getElementById('stars'),sctx=starCanvas.getContext('2d');let stars=[];
function resizeStars(){starCanvas.width=innerWidth*devicePixelRatio;starCanvas.height=innerHeight*devicePixelRatio;starCanvas.style.width=innerWidth+'px';starCanvas.style.height=innerHeight+'px';stars=Array.from({length:Math.min(170,innerWidth/5)},()=>({x:Math.random()*starCanvas.width,y:Math.random()*starCanvas.height,r:Math.random()*1.2+.2,a:Math.random()*.65+.15,v:Math.random()*.15+.025}))}
function drawStars(){sctx.clearRect(0,0,starCanvas.width,starCanvas.height);stars.forEach(p=>{p.y+=p.v*devicePixelRatio;if(p.y>starCanvas.height)p.y=0;sctx.fillStyle=`rgba(157,205,255,${p.a})`;sctx.beginPath();sctx.arc(p.x,p.y,p.r*devicePixelRatio,0,Math.PI*2);sctx.fill()});requestAnimationFrame(drawStars)}resizeStars();drawStars();addEventListener('resize',resizeStars);
let scene, camera, renderer, orb, rings=[], particles, mouse={x:0,y:0},hover=false,clock;
async function initOrb(){
 const fallback=document.getElementById('orbFallback'),canvas=document.getElementById('orbCanvas');
 try{
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.z=8;
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
  clock=new THREE.Clock();scene.add(new THREE.AmbientLight(0x91caff,.9));
  const key=new THREE.PointLight(0x5eeaff,28,20);key.position.set(3,3,5);scene.add(key);
  const violet=new THREE.PointLight(0x7957ff,22,20);violet.position.set(-4,-2,1);scene.add(violet);
  orb=new THREE.Group();scene.add(orb);
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.02,5),new THREE.MeshPhysicalMaterial({color:0x253e9c,emissive:0x214cff,emissiveIntensity:1.6,metalness:.45,roughness:.12,transmission:.18,thickness:1.5,clearcoat:1,clearcoatRoughness:.05}));orb.add(core);
  const inner=new THREE.Mesh(new THREE.IcosahedronGeometry(.52,4),new THREE.MeshBasicMaterial({color:0xbafcff,wireframe:true,transparent:true,opacity:.48}));orb.add(inner);
  const nucleus=new THREE.Mesh(new THREE.SphereGeometry(.29,48,48),new THREE.MeshBasicMaterial({color:0xe5ffff}));orb.add(nucleus);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(1.25,48,48),new THREE.MeshBasicMaterial({color:0x438dff,transparent:true,opacity:.075,side:THREE.BackSide}));orb.add(glow);
  const ringMats=[0x80efff,0x9d83ff,0x6eabff,0xc3faff];
  for(let i=0;i<7;i++){let g=new THREE.TorusGeometry(1.48+(i%3)*.17,.009+(i%2)*.006,8,220);let m=new THREE.MeshStandardMaterial({color:ringMats[i%4],emissive:ringMats[i%4],emissiveIntensity:1.7,metalness:.8,roughness:.2,transparent:true,opacity:.75});let r=new THREE.Mesh(g,m);r.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);r.userData={speed:(Math.random()-.5)*.3,axis:i%3};orb.add(r);rings.push(r)}
  for(let i=0;i<3;i++){let geo=new THREE.TorusGeometry(1.95+i*.13,.018,5,180);let mesh=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0x83dfff,metalness:.9,roughness:.12,transparent:true,opacity:.23,transmission:.5}));mesh.rotation.set(i*.9,i*.7,1.2*i);orb.add(mesh);rings.push(mesh)}
  const count=1700,positions=new Float32Array(count*3),colors=new Float32Array(count*3);for(let i=0;i<count;i++){let rad=1.6+Math.random()*1.1,theta=Math.random()*Math.PI*2,phi=Math.acos(2*Math.random()-1);positions[i*3]=rad*Math.sin(phi)*Math.cos(theta);positions[i*3+1]=rad*Math.sin(phi)*Math.sin(theta);positions[i*3+2]=rad*Math.cos(phi);let c=new THREE.Color().setHSL(.52+Math.random()*.18,.8,.55+Math.random()*.3);colors.set([c.r,c.g,c.b],i*3)}
  let pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(positions,3));pg.setAttribute('color',new THREE.BufferAttribute(colors,3));particles=new THREE.Points(pg,new THREE.PointsMaterial({size:.018,vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending}));orb.add(particles);
  const resize=()=>{let w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('pointermove',e=>{let r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width-.5;mouse.y=(e.clientY-r.top)/r.height-.5;hover=true});canvas.addEventListener('pointerleave',()=>hover=false);canvas.addEventListener('click',()=>{orb.scale.setScalar(1.13);setTimeout(()=>orb&&orb.scale.setScalar(1),220)});
  fallback.style.display='none';
  function animate(){requestAnimationFrame(animate);let t=clock.getElapsedTime();orb.rotation.y+=.0025;orb.rotation.x+=(mouse.y*.25-orb.rotation.x)*.025;orb.rotation.z+=(mouse.x*.18-orb.rotation.z)*.025;orb.scale.setScalar(1+(hover?.025:0)+Math.sin(t*1.2)*.012);rings.forEach((r,i)=>{r.rotation.x+=r.userData.speed*.012;r.rotation.y+=r.userData.speed*.018});particles.rotation.y=-t*.025;particles.rotation.x=Math.sin(t*.15)*.08;core.material.emissiveIntensity=1.4+Math.sin(t*2)*.35+(hover?.8:0);nucleus.scale.setScalar(1+Math.sin(t*2.8)*.08);renderer.render(scene,camera)}animate();
 }catch(e){canvas.style.display='none';fallback.style.display='block'}
}
initOrb();
function enterOmniverse(e){if(e)e.preventDefault();document.getElementById('landing').style.display='none';document.getElementById('command').style.display='block';document.getElementById('topbar').style.position='fixed';window.scrollTo(0,0);document.getElementById('prompt').focus()}
function openTool(name){enterOmniverse();selectMode(name)}
function selectMode(name){document.getElementById('modeName').textContent=name;document.querySelectorAll('.side-btn').forEach(b=>b.classList.remove('active'));let msg=document.createElement('div');msg.className='message ai';msg.innerHTML='<span class="who">OMNITRIX / CORE</span>'+name+' selected. Describe what you want to work on, and I will help structure the next step.';document.getElementById('messages').appendChild(msg);document.getElementById('sidebar').classList.remove('open')}
function newChat(){document.getElementById('messages').innerHTML='<div class="message ai"><span class="who">OMNITRIX / CORE</span>New session initialized. What shall we explore?</div>';document.getElementById('modeName').textContent='OMNI CHAT';document.getElementById('sidebar').classList.remove('open')}
function addMessage(text,who){let el=document.createElement('div');el.className='message '+who;let label=document.createElement('span');label.className='who';label.textContent=who==='user'?'YOU / TRANSMISSION':'OMNITRIX / CORE';el.appendChild(label);el.appendChild(document.createTextNode(text));let box=document.getElementById('messages');box.appendChild(el);box.scrollTop=box.scrollHeight}
async function sendMessage(){
 const input=document.getElementById('prompt'),value=input.value.trim();if(!value)return;
 addMessage(value,'user');input.value='';
 const box=document.getElementById('messages'),wait=document.createElement('div');wait.className='message ai';
 wait.innerHTML='<span class="who">OMNITRIX / CORE</span><span class="thinking">CONTACTING INTELLIGENCE ENGINES ···</span>';box.appendChild(wait);box.scrollTop=box.scrollHeight;
 const history=[...box.querySelectorAll('.message')].slice(-11,-1).map(el=>({role:el.classList.contains('user')?'user':'assistant',content:[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim()})).filter(m=>m.content);
 try{
  const response=await fetch('/.netlify/functions/omni',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:value,history})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'The AI service could not respond.');
  wait.remove();addMessage(data.answer,'ai');
  const meta=document.createElement('div');meta.className='message ai';meta.style.cssText='font-size:10px;opacity:.65;padding-top:0';meta.textContent=`ENGINE: ${data.provider} · ${data.model}${data.fallback?' · FALLBACK ROUTING USED':''}`;box.appendChild(meta);box.scrollTop=box.scrollHeight;
 }catch(error){wait.remove();addMessage(`Connection issue: ${error.message}`,'ai')}
}
function filePicked(input){if(input.files[0])addMessage('File selected: '+input.files[0].name+'. File transfer is a UI preview; connect secure storage and a model endpoint to process its contents.','ai')}
let recognition=null;function toggleVoice(){let b=document.getElementById('voiceBtn');if(!('webkitSpeechRecognition'in window||'SpeechRecognition'in window)){addMessage('Voice input is not supported in this browser. Try a browser with speech recognition support.','ai');return}let SR=window.SpeechRecognition||window.webkitSpeechRecognition;recognition=new SR();recognition.lang='en-US';recognition.onresult=e=>{document.getElementById('prompt').value=e.results[0][0].transcript;b.classList.remove('selected')};recognition.onend=()=>b.classList.remove('selected');recognition.start();b.classList.add('selected')}
