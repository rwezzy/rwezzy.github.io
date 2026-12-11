// Preview-only replacement for the flat Contact book. No downloaded assets.
const change=(source,before,after)=>{
 if(!source.includes(before))throw Error('Missing contact notebook anchor: '+before.slice(0,70));
 return source.replace(before,after);
};

export function polishContactProps(source) {
 const start=source.indexOf('  // ------------------------------------------------------------ Contact book');
 const end=source.indexOf('  const targets = {',start);
 if(start<0||end<0)throw Error('Contact book boundaries missing');
 source=source.slice(0,start)+`
  // ------------------------------------------------------------ Contact book
  // A portrait memo pad propped on its hard covers, with a fine top binding.
  // Seven o'clock is 30 degrees left of the viewer.
  const notebook=new THREE.Group();notebook.name='Contact / red spiral notepad';
  notebook.position.set(.66,0,.20);
  notebook.scale.set(.83,.92,.92);
  // It sits on the right of the desk, nearly beneath the camera's x position.
  // Turn from that local viewing direction so the opened back cover is visible.
  notebook.rotation.y=-Math.PI/6;group.add(notebook);
  const notebookRed=material('#a71e32',{roughness:.78,metalness:0});
  const bindingMetal=material('#303932',{roughness:.34,metalness:.6});
  // A shallow 18-degree opening keeps the covers close to the paper stack.
  const frontAngle=.14,rearAngle=.18,hingeDepth=.032;
  const hingeHeight=.214*Math.cos(frontAngle)+.0035*Math.sin(frontAngle);
  const notepadBody=new THREE.Group();notepadBody.position.set(0,hingeHeight,hingeDepth);
  notepadBody.rotation.x=-frontAngle;notebook.add(notepadBody);
  const backing=pageHit(mesh(box(.150,.214,.003,.002),notebookRed,notepadBody),'contact');
  backing.position.set(0,-.107,-.002);
  // The hard back cover opens behind the paper and rests on the desk itself.
  // Its lower edge and the front cover's edge both meet y=0.
  const rearLength=(hingeHeight-.0015*Math.sin(rearAngle))/Math.cos(rearAngle);
  const rearHinge=new THREE.Group();rearHinge.position.set(0,hingeHeight,hingeDepth);
  rearHinge.rotation.x=rearAngle;notebook.add(rearHinge);
  const rearCover=pageHit(mesh(box(.150,rearLength,.003,.0014),notebookRed,rearHinge),'contact');
  rearCover.name='Contact / hard back cover supporting the pad';
  rearCover.position.set(0,-rearLength/2,0);
  const paperEdge=material('#e4e6dc',{roughness:1,metalness:0});
  for(let i=0;i<5;i++){
    const layer=pageHit(mesh(box(.141,.205,.0012,.0005),i%2?paper:paperEdge,notepadBody),'contact');
    layer.position.set(0,-.103,.0005+i*.0014);
  }
  const notebookFace=new THREE.Group();notebookFace.position.set(0,0,.008);
  notepadBody.add(notebookFace);
  const contactMap=canvasMap(632,1020,(ctx,w,h)=>{
    ctx.fillStyle='#f7f7ef';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#61723e';ctx.font='500 44px Figtree, Arial, sans-serif';ctx.fillText('Contact',60,108);
    ctx.fillStyle='#30392d';ctx.font='500 104px Figtree, Arial, sans-serif';ctx.fillText("Let's talk.",60,320);
    ctx.strokeStyle='#c8cec1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(60,380);ctx.lineTo(w-60,380);ctx.stroke();
    ctx.font='500 32px Figtree, Arial, sans-serif';ctx.fillText('kama.rwezahura@gmail.com',60,480);
    ctx.font='36px Figtree, Arial, sans-serif';ctx.fillText('github.com/rwezzy',60,560);
    ctx.fillStyle='#67725e';ctx.font='34px Figtree, Arial, sans-serif';ctx.fillText('Keith Rwezahura',60,900);
  });
  const fixedPage=pageHit(mesh(box(.141,.205,.001,.0004),paper,notebookFace),'contact');
  fixedPage.position.set(0,-.1025,-.0006);
  const contactPage=pageHit(plane(.140,.204,basic({map:contactMap}),notebookFace),'contact');
  contactPage.position.set(0,-.1025,.0001);
  const paintContactCover=(ctx,w,h)=>{
    ctx.fillStyle='#b51e36';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fffdf5';ctx.textAlign='center';ctx.font='600 150px Figtree, Arial, sans-serif';
    ctx.fillText('Contact',w/2,490);
    const x=w/2-78,y=610,ew=156,eh=100;
    ctx.strokeStyle='#fffdf5';ctx.lineWidth=10;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();ctx.roundRect(x,y,ew,eh,10);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+4,y+8);ctx.lineTo(w/2,y+58);ctx.lineTo(x+ew-4,y+8);ctx.stroke();
  };
  // Match the narrower physical cover so the lettering keeps its proportions.
  const coverMap=canvasMap(692,1040,paintContactCover);
  const linedMap=canvasMap(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#f7f6ed';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#d8dfcf';ctx.lineWidth=1;
    for(let y=58;y<235;y+=27){ctx.beginPath();ctx.moveTo(23,y);ctx.lineTo(w-23,y);ctx.stroke();}
  });
  const leafFront=material('#ffffff',{map:linedMap,roughness:.94,metalness:0,side:THREE.FrontSide});
  const leafBack=material('#f5f3e8',{roughness:.94,metalness:0,side:THREE.BackSide});
  const coverFront=material('#ffffff',{map:coverMap,roughness:.82,metalness:0,side:THREE.FrontSide});
  const coverBack=material('#a71e32',{roughness:.82,metalness:0,side:THREE.BackSide});
  function shapeLeaf(leaf,bend){
    if(Math.abs(bend-leaf.bend)<.00001)return;
    leaf.bend=bend;const positions=leaf.geometry.attributes.position;
    let y=0,z=0;
    for(let row=0;row<=24;row++){
      const s=row/24;
      if(row){const angle=bend*Math.pow(Math.max(0,((row-.5)/24-.45)/.55),2);y-=leaf.length/24*Math.cos(angle);z+=leaf.length/24*Math.sin(angle);}
      const inset=(row===0||row===24) ? .002 : 0;
      for(let col=0;col<=8;col++){
        const u=col/8;
        positions.setXYZ(row*9+col,(u-.5)*(leaf.width-2*inset),y,z+.00035*Math.sin(Math.PI*u)*Math.sin(Math.PI*s));
      }
    }
    positions.needsUpdate=true;leaf.geometry.computeVertexNormals();
  }
  function makeLeaf(name,width,length,angle,z,bend,front,back){
    const hinge=new THREE.Group();hinge.name=name;hinge.position.set(0,0,z);hinge.rotation.x=angle;notepadBody.add(hinge);
    const geometry=keep(new THREE.BufferGeometry());
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(25*9*3),3));
    const uv=[],indices=[];
    for(let row=0;row<=24;row++)for(let col=0;col<=8;col++){
      uv.push(col/8,1-row/24);
      if(row<24&&col<8){const a=row*9+col,c=a+9;indices.push(a,c,a+1,a+1,c,c+1);}
    }
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
    // Arc length bounds every bent state without per-frame bounds allocation.
    geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),Math.hypot(width/2,length));
    pageHit(mesh(geometry,front,hinge),'contact');pageHit(mesh(geometry,back,hinge),'contact');
    const leaf={hinge,geometry,width,length,angle,z,baseBend:bend,bend:NaN};
    shapeLeaf(leaf,bend);return leaf;
  }
  const paperLeaves=[0,1,2].map(i=>makeLeaf('Contact / front paper leaf '+(i+1),.141,.206-i*.0015,-.002-i*.004,.0095+i*.001,.015+i*.008,leafFront,leafBack));
  // Loose pages hang in the opening between the hard covers. Small differences
  // in angle and curl expose separate paper edges rather than one solid block.
  const hangingLeaves=Array.from({length:5},(_,i)=>makeLeaf('Contact / hanging paper leaf '+(i+1),.141,.201+(i%2)*.0004,frontAngle+.025+i*.026,-.0045-i*.00055,.012+i*.008,leafFront,leafBack));
  const coverLeaf=makeLeaf('Contact / hard red front cover',.147,.197,-.016,.014,0,coverFront,coverBack);
  const coverBoard=pageHit(mesh(box(.147,.197,.0012,.0005),notebookRed,coverLeaf.hinge),'contact');
  coverBoard.position.set(0,-.0985,-.0008);
  const flippingLeaves=[coverLeaf,...paperLeaves.slice().reverse(),...hangingLeaves];
  const leafDelay=.5/(flippingLeaves.length-1);
  const ringGeometry=keep(new THREE.TorusGeometry(.0074,.00085,8,24));
  // Nine close-set loops read as a notebook binding at the desk's small scale.
  for(let i=0;i<9;i++){
    const ring=pageHit(mesh(ringGeometry,bindingMetal,notepadBody),'contact');
    ring.rotation.y=Math.PI/2;ring.position.set((i-4)*.0148,.0015,.006);
  }
  document.fonts?.ready.then(()=>{
    if(disposed)return;
    const canvas=coverMap.image;paintContactCover(canvas.getContext('2d'),canvas.width,canvas.height);
    coverMap.needsUpdate=true;
  });

`+source.slice(end);
 source=change(source,"contact: { id: 'contact', kind: 'notebook', object: notebook, center: new THREE.Vector3(), normal: new THREE.Vector3(), up: new THREE.Vector3(), width: .22, height: .165, openProgress: 0 }", "contact: { id: 'contact', title: 'Contact', kind: 'notebook', object: notebook, center: new THREE.Vector3(), normal: new THREE.Vector3(), up: new THREE.Vector3(), width: .140*notebook.scale.x, height: .204*notebook.scale.y, openProgress: 0 }");
 source=source.replace(/    targets\.contact\.center\.set[\s\S]*?    targets\.contact\.height = [^;]+;/,`    targets.contact.center.set(0,-.1025,.001).applyMatrix4(notebookFace.matrixWorld);
    targets.contact.normal.set(0,0,1).transformDirection(notebookFace.matrixWorld);
    targets.contact.up.set(0,1,0).transformDirection(notebookFace.matrixWorld);
    targets.contact.height=.204*notebook.scale.y;`);
 const leavesStart=source.indexOf('  const flutterLeaves =');
 const leavesEnd=source.indexOf('  function registerAssembly',leavesStart);
 if(leavesStart<0||leavesEnd<0)throw Error('Contact animation boundaries missing');
 source=source.slice(0,leavesStart)+`  function setNotebookOpen(value){
    if(disposed)return;
    const t=clamp01(value);
    flippingLeaves.forEach((leaf,i)=>{
      const phase=clamp01((t-i*leafDelay)/.5),turn=phase*phase*(3-2*phase);
      leaf.hinge.rotation.x=THREE.MathUtils.lerp(leaf.angle,-Math.PI*2+.03,turn);
      leaf.hinge.position.z=THREE.MathUtils.lerp(leaf.z,-.006-i*.001,turn);
      leaf.hinge.position.y=.003*Math.sin(Math.PI*turn);
      shapeLeaf(leaf,i===0 ? 0 : leaf.baseBend*(1-2*turn)+.9*Math.sin(Math.PI*phase));
    });
    targets.contact.openProgress=t;updateTargets(t);
  }
  setNotebookOpen(0);

`+source.slice(leavesEnd);
 return source;
}
