(() => {
const svgNS="http://www.w3.org/2000/svg";
const $=id=>document.getElementById(id);
const svg=$("circuitSvg"), nodesLayer=$("nodesLayer"), wiresLayer=$("wiresLayer"), previewLayer=$("previewLayer");
let nodes=[], wires=[], selected=null, tool="select", connectStart=null, drag=null, zoom=1, history=[], future=[], simValues={}, currentTab="truth";
let idCounter=1;
const gateTypes=["AND","OR","NOT","NAND","NOR","XOR","XNOR"];
const defaults={input:0,output:1,AND:2,OR:2,NOT:1,NAND:2,NOR:2,XOR:2,XNOR:2};
function log(msg,bad=false){const c=$("console");c.textContent+=`\n[${new Date().toLocaleTimeString()}] ${msg}`;c.scrollTop=c.scrollHeight;if(bad)c.classList.add("bad")}
function saveHistory(){history.push(JSON.stringify({nodes,wires,idCounter}));if(history.length>80)history.shift();future=[]}
function restore(data){const d=JSON.parse(data);nodes=d.nodes;wires=d.wires;idCounter=d.idCounter;selected=null;render();inspect()}
function undo(){if(!history.length)return;future.push(JSON.stringify({nodes,wires,idCounter}));restore(history.pop());log("Undo applied")}
function redo(){if(!future.length)return;history.push(JSON.stringify({nodes,wires,idCounter}));restore(future.pop());log("Redo applied")}
function makeNode(kind,x,y,extra={}){const n={id:"n"+idCounter++,kind,x,y,label:extra.label||kind,inputs:defaults[kind]??0,state:0,...extra};nodes.push(n);return n}
function addNode(kind,x=600,y=350){saveHistory();const n=makeNode(kind,x,y);selected=n.id;render();inspect();log(`${kind} component added`);return n}
function point(n,side,index=0){if(side==="out")return{x:n.x+54,y:n.y};const count=n.inputs||1;return{x:n.x-54,y:n.y+(index-(count-1)/2)*17}}
function nodeBy(id){return nodes.find(n=>n.id===id)}
function wirePath(w){const a=nodeBy(w.from),b=nodeBy(w.to);if(!a||!b)return"";const p=point(a,"out"),q=point(b,"in",w.inputIndex);const mid=(p.x+q.x)/2;return`M ${p.x} ${p.y} C ${mid} ${p.y}, ${mid} ${q.y}, ${q.x} ${q.y}`}
function el(name,attrs={},parent){const e=document.createElementNS(svgNS,name);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(parent)parent.appendChild(e);return e}
function render(){
  nodesLayer.innerHTML="";wiresLayer.innerHTML="";previewLayer.innerHTML="";
  wires.forEach(w=>{const a=nodeBy(w.from),b=nodeBy(w.to);if(!a||!b)return;const value=simValues[w.from]??0;const path=el("path",{d:wirePath(w),class:"wire "+(w.id===selected?"selected ":"")+(value?"value1":"value0"),"data-wire":w.id},wiresLayer);path.addEventListener("click",e=>{e.stopPropagation();if(tool==="delete"){saveHistory();wires=wires.filter(x=>x.id!==w.id);render();return}selected=w.id;inspect();render()})});
  nodes.forEach(n=>drawNode(n));
  $("emptyHint").style.display=nodes.length?"none":"block";
  $("statusText").textContent=`${tool.toUpperCase()} · ${nodes.length} components · ${wires.length} connections`;
  $("metricNodes").textContent=nodes.length;$("metricWires").textContent=wires.length;
}
function drawNode(n){
 const g=el("g",{class:"gate-node "+(selected===n.id?"selected":""),"data-node":n.id,transform:`translate(${n.x} ${n.y})`},nodesLayer);
 let body;
 if(n.kind==="input") body=el("rect",{x:-39,y:-19,width:78,height:38,rx:7,class:"gate-body"},g);
 else if(n.kind==="output") body=el("rect",{x:-39,y:-19,width:78,height:38,rx:7,class:"gate-body"},g);
 else if(n.kind==="NOT"||n.kind==="NAND"||n.kind==="NOR"||n.kind==="XNOR"){
   body=el("path",{d:"M -29 -26 L 27 0 L -29 26 Z",class:"gate-body"},g);
   if(["NAND","NOR","XNOR"].includes(n.kind))el("circle",{cx:34,cy:0,r:6,class:"gate-body"},g);
 } else {
   body=el("rect",{x:-31,y:-27,width:62,height:54,rx:7,class:"gate-body"},g);
   el("text",{x:0,y:5,class:"gate-label"},g).textContent=n.kind;
 }
 if(n.kind==="input"||n.kind==="output")el("text",{x:0,y:5,class:"gate-label"},g).textContent=n.kind==="input"?`${n.label}=${n.state}`:`${n.label}`;
 if(["NOT","NAND","NOR","XNOR"].includes(n.kind))el("text",{x:-1,y:5,class:"gate-label"},g).textContent=n.kind;
 if(gateTypes.includes(n.kind))el("text",{x:0,y:43,class:"gate-sub"},g).textContent=n.label;
 if(n.kind==="input")el("circle",{cx:40,cy:0,r:5,class:"pin"},g).addEventListener("click",e=>{e.stopPropagation();handlePin(n,"out",0)});
 else if(n.kind==="output")el("circle",{cx:-40,cy:0,r:5,class:"pin"},g).addEventListener("click",e=>{e.stopPropagation();handlePin(n,"in",0)});
 else{
   for(let i=0;i<n.inputs;i++){const p=point(n,"in",i);const pin=el("circle",{cx:p.x-n.x,cy:p.y-n.y,r:5,class:"pin"},g);pin.addEventListener("click",e=>{e.stopPropagation();handlePin(n,"in",i)})}
   el("circle",{cx:54,cy:0,r:5,class:"pin"},g).addEventListener("click",e=>{e.stopPropagation();handlePin(n,"out",0)});
 }
 g.addEventListener("pointerdown",e=>{if(e.target.classList.contains("pin"))return;e.stopPropagation();if(tool==="delete"){saveHistory();deleteNode(n.id);return}if(tool==="wire")return;selected=n.id;inspect();render();drag={id:n.id,startX:e.clientX,startY:e.clientY,origX:n.x,origY:n.y};g.setPointerCapture?.(e.pointerId)});
 g.addEventListener("click",e=>{e.stopPropagation();selected=n.id;inspect();render()});
}
function handlePin(n,side,index){
 if(tool==="delete"){saveHistory();wires=wires.filter(w=>!(side==="out"?w.from===n.id:w.to===n.id&&w.inputIndex===index));render();return}
 if(side==="out"){connectStart=n.id;log(`Output selected: ${n.label}. Choose a destination input.`);$("statusText").textContent="Choose a destination input pin";return}
 if(!connectStart){log("Choose an output pin first.",true);return}
 if(connectStart===n.id){log("A component cannot connect to itself.",true);return}
 saveHistory();wires=wires.filter(w=>!(w.to===n.id&&w.inputIndex===index));wires.push({id:"w"+idCounter++,from:connectStart,to:n.id,inputIndex:index});log(`Connected ${nodeBy(connectStart)?.label} → ${n.label}`);connectStart=null;simulate(false);render();inspect();
}
function deleteNode(id){nodes=nodes.filter(n=>n.id!==id);wires=wires.filter(w=>w.from!==id&&w.to!==id);if(selected===id)selected=null;render();inspect()}
function evaluate(){
 const values={};nodes.filter(n=>n.kind==="input").forEach(n=>values[n.id]=Number(n.state)||0);
 const visiting=new Set(),done=new Set(),errors=[];
 function calc(id){if(done.has(id))return values[id]??0;if(visiting.has(id)){errors.push("Feedback loop detected");return 0}const n=nodeBy(id);if(!n)return 0;if(n.kind==="input"){done.add(id);return values[id]}
 visiting.add(id);const ins=[];for(let i=0;i<n.inputs;i++){const w=wires.find(w=>w.to===id&&w.inputIndex===i);if(!w){errors.push(`${n.label}: input ${i+1} is not connected`);ins.push(0)}else ins.push(calc(w.from))}
 let v=0;if(n.kind==="output")v=ins[0]||0;else if(n.kind==="NOT")v=ins[0]?0:1;else if(n.kind==="AND"||n.kind==="NAND")v=ins.every(Boolean)?1:0;else if(n.kind==="OR"||n.kind==="NOR")v=ins.some(Boolean)?1:0;else if(n.kind==="XOR"||n.kind==="XNOR")v=ins.reduce((a,b)=>a^b,0);if(["NAND","NOR","XNOR"].includes(n.kind))v=v?0:1;
 visiting.delete(id);done.add(id);values[id]=v;return v}
 nodes.filter(n=>n.kind==="output").forEach(n=>calc(n.id));return{values,errors}
}
function simulate(show=true){const r=evaluate();simValues=r.values;render();const outs=nodes.filter(n=>n.kind==="output").map(n=>`${n.label}: ${r.values[n.id]??"?"}`);$("metricOutput").textContent=outs.join(" · ")||"—";const box=$("validation");if(r.errors.length){box.className="validation error";box.innerHTML=`<b>⚠ ${r.errors.length} issue(s)</b><p>${[...new Set(r.errors)].slice(0,3).join("<br>")}</p>`}else{box.className="validation";box.innerHTML="<b>✓ Circuit evaluated successfully</b><p>Combinational paths are connected and no feedback loop was detected.</p>"}if(show)log(r.errors.length?"Simulation completed with warnings":"Simulation completed · "+outs.join(", "),!!r.errors.length);return r}
function inspect(){
 const n=nodeBy(selected);const panel=$("inspector");$("selectionType").textContent=n?n.kind.toUpperCase():"NO SELECTION";
 if(!n){panel.innerHTML='<div class="inspector-empty"><div>⌖</div><b>Select a component</b><p>Properties, pin states and actions will appear here.</p></div>';return}
 let html=`<div class="property"><label>Component</label><input id="propLabel" value="${escapeHtml(n.label)}"></div>`;
 if(n.kind==="input")html+=`<div class="property"><label>Input value</label><select id="propState"><option value="0" ${n.state==0?"selected":""}>0 · LOW</option><option value="1" ${n.state==1?"selected":""}>1 · HIGH</option></select></div>`;
 if(gateTypes.includes(n.kind)&&n.kind!=="NOT")html+=`<div class="property"><label>Number of inputs</label><select id="propInputs">${[2,3,4,5,6].map(x=>`<option ${n.inputs===x?"selected":""}>${x}</option>`).join("")}</select></div>`;
 html+=`<div class="property"><label>Component ID</label><div class="muted">${n.id}</div></div><div class="property-actions"><button id="duplicateNode">Duplicate</button><button id="deleteNodeBtn">Delete component</button></div>`;
 panel.innerHTML=html;
 $("propLabel").addEventListener("change",e=>{saveHistory();n.label=e.target.value||n.kind;render()});
 if($("propState"))$("propState").addEventListener("change",e=>{saveHistory();n.state=Number(e.target.value);simulate(false)});
 if($("propInputs"))$("propInputs").addEventListener("change",e=>{saveHistory();n.inputs=Number(e.target.value);wires=wires.filter(w=>w.to!==n.id||w.inputIndex<n.inputs);render()});
 $("duplicateNode").onclick=()=>{const cp={...n,id:"n"+idCounter++,x:n.x+90,y:n.y+65,label:n.label+" copy"};saveHistory();nodes.push(cp);selected=cp.id;render();inspect()};
 $("deleteNodeBtn").onclick=()=>{saveHistory();deleteNode(n.id)};
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function svgCoords(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
svg.addEventListener("pointermove",e=>{if(!drag)return;const p=svgCoords(e),n=nodeBy(drag.id);if(n){n.x=Math.round(p.x/24)*24;n.y=Math.round(p.y/24)*24;render()}});
svg.addEventListener("pointerup",()=>{if(drag){drag=null;saveHistory()}});
svg.addEventListener("click",e=>{if(e.target===svg||e.target.classList.contains("grid-bg")){if(tool==="delete")return;selected=null;inspect();render()}});
function setTool(t){tool=t;["select","wire","delete"].forEach(x=>$((x==="wire"?"wireTool":x==="delete"?"deleteTool":"selectTool")).classList.toggle("active",x===t));connectStart=null;render()}
document.querySelectorAll(".mode-btn").forEach(b=>b.addEventListener("click",()=>setTool(b.id==="wireTool"?"wire":b.id==="deleteTool"?"delete":"select")));
document.querySelectorAll(".palette-item").forEach(b=>{b.addEventListener("click",()=>addNode(b.dataset.kind,560+Math.random()*100,300+Math.random()*100));b.addEventListener("dragstart",e=>e.dataTransfer.setData("kind",b.dataset.kind))});
$("canvasWrap").addEventListener("dragover",e=>e.preventDefault());
$("canvasWrap").addEventListener("drop",e=>{e.preventDefault();const kind=e.dataTransfer.getData("kind");if(kind){const p=svgCoords(e);addNode(kind,Math.round(p.x/24)*24,Math.round(p.y/24)*24)}});
document.querySelectorAll(".quick-item").forEach(b=>b.onclick=()=>loadPreset(b.dataset.circuit));
function clearCircuit(){saveHistory();nodes=[];wires=[];selected=null;idCounter=1;render();inspect();$("truthTable").innerHTML='<p class="muted">Circuit cleared.</p>'}
function connect(a,b,i=0){wires.push({id:"w"+idCounter++,from:a.id,to:b.id,inputIndex:i})}
function loadPreset(type){
 saveHistory();nodes=[];wires=[];idCounter=1;let a,b,c,s,out;
 if(type==="half"){a=makeNode("input",150,280,{label:"A"});b=makeNode("input",150,400,{label:"B"});s=makeNode("XOR",420,280,{label:"SUM"});c=makeNode("AND",420,430,{label:"CARRY"});out=makeNode("output",700,280,{label:"SUM"});let o2=makeNode("output",700,430,{label:"CARRY"});connect(a,s,0);connect(b,s,1);connect(a,c,0);connect(b,c,1);connect(s,out);connect(c,o2)}
 if(type==="full"){a=makeNode("input",120,240,{label:"A"});b=makeNode("input",120,360,{label:"B"});c=makeNode("input",120,480,{label:"Cin"});let x=makeNode("XOR",350,280,{label:"A XOR B"}),y=makeNode("XOR",570,280,{label:"SUM"}),g1=makeNode("AND",350,440,{label:"AB"}),g2=makeNode("AND",570,450,{label:"Cin·(A⊕B)"}),or=makeNode("OR",790,440,{label:"CARRY"}),o1=makeNode("output",980,280,{label:"SUM"}),o2=makeNode("output",980,450,{label:"CARRY"});connect(a,x,0);connect(b,x,1);connect(x,y,0);connect(c,y,1);connect(a,g1,0);connect(b,g1,1);connect(c,g2,0);connect(x,g2,1);connect(g1,or,0);connect(g2,or,1);connect(y,o1);connect(or,o2)}
 if(type==="mux"){a=makeNode("input",150,240,{label:"D0"});b=makeNode("input",150,360,{label:"D1"});c=makeNode("input",150,480,{label:"S"});let not=makeNode("NOT",370,240),g1=makeNode("AND",570,260,{label:"D0·S̅"}),g2=makeNode("AND",570,430,{label:"D1·S"}),or=makeNode("OR",790,340),o=makeNode("output",980,340,{label:"Y"});connect(c,not);connect(a,g1,0);connect(not,g1,1);connect(b,g2,0);connect(c,g2,1);connect(g1,or,0);connect(g2,or,1);connect(or,o)}
 if(type==="decoder"){a=makeNode("input",150,280,{label:"A"});b=makeNode("input",150,420,{label:"B"});let na=makeNode("NOT",360,220),nb=makeNode("NOT",360,480);connect(a,na);connect(b,nb);let terms=[];for(let i=0;i<4;i++){let g=makeNode("AND",620,170+i*145,{label:"Y"+i});terms.push(g);connect((i&2)?a:na,g,0);connect((i&1)?b:nb,g,1);let o=makeNode("output",850,170+i*145,{label:"Y"+i});connect(g,o)}}
 selected=null;render();inspect();simulate(false);log(`Loaded ${type} circuit preset`);setTool("select")
}
$("starterBtn").onclick=()=>loadPreset("half");
$("runBtn").onclick=()=>simulate(true);
$("newBtn").onclick=()=>{if(confirm("Start a new circuit? Unsaved work will be cleared."))clearCircuit()};
$("saveBtn").onclick=()=>{const data=JSON.stringify({app:"LogicLab Pro",version:1,nodes,wires,idCounter},null,2);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));a.download="logiclab-circuit.json";a.click();URL.revokeObjectURL(a.href);log("Circuit JSON downloaded")};
$("loadBtn").onclick=()=>$("fileInput").click();
$("fileInput").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.nodes)||!Array.isArray(d.wires))throw Error("Invalid circuit file");saveHistory();nodes=d.nodes;wires=d.wires;idCounter=d.idCounter||1;selected=null;render();inspect();simulate(false);log("Circuit loaded")}catch(err){alert("Could not open file: "+err.message)}};r.readAsText(f);e.target.value=""};
$("exportBtn").onclick=()=>{const clone=svg.cloneNode(true);clone.setAttribute("xmlns",svgNS);clone.setAttribute("width","1200");clone.setAttribute("height","760");const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:"image/svg+xml"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="logiclab-circuit.svg";a.click();URL.revokeObjectURL(a.href);log("SVG diagram exported")};
$("themeBtn").onclick=()=>document.body.classList.toggle("light");
$("undoBtn").onclick=undo;$("redoBtn").onclick=redo;
$("zoomIn").onclick=()=>{zoom=Math.min(1.8,zoom+.1);$("zoomLabel").textContent=Math.round(zoom*100)+"%";svg.style.transform=`scale(${zoom})`;svg.style.transformOrigin="center center"};
$("zoomOut").onclick=()=>{zoom=Math.max(.6,zoom-.1);$("zoomLabel").textContent=Math.round(zoom*100)+"%";svg.style.transform=`scale(${zoom})`;svg.style.transformOrigin="center center"};
$("fitBtn").onclick=()=>{zoom=1;svg.style.transform="";$("zoomLabel").textContent="100%"};
$("generateTruth").onclick=generateTruth;
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{currentTab=b.dataset.tab;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));["truth","expression","console"].forEach(x=>$((x==="truth"?"truthPanel":x==="expression"?"expressionPanel":"consolePanel")).classList.toggle("hidden",x!==currentTab));if(currentTab==="expression")makeExpression()});
function inputs(){return nodes.filter(n=>n.kind==="input")}
function generateTruth(){
 const ins=inputs(),outs=nodes.filter(n=>n.kind==="output");if(!ins.length||!outs.length){$("truthTable").innerHTML='<p class="muted">Add at least one input and one output component.</p>';return}
 if(ins.length>8){$("truthTable").innerHTML='<p class="muted">Truth table is limited to 8 inputs (256 rows) to keep the browser responsive.</p>';return}
 let html="<table><thead><tr>"+ins.map(n=>`<th>${escapeHtml(n.label)}</th>`).join("")+outs.map(n=>`<th>${escapeHtml(n.label)}</th>`).join("")+"</tr></thead><tbody>";
 const old=ins.map(n=>n.state);
 for(let r=0;r<2**ins.length;r++){ins.forEach((n,i)=>n.state=(r>>(ins.length-i-1))&1);const res=evaluate();html+="<tr>"+ins.map(n=>`<td>${n.state}</td>`).join("")+outs.map(n=>`<td>${res.values[n.id]??"?"}</td>`).join("")+"</tr>"}
 ins.forEach((n,i)=>n.state=old[i]);html+="</tbody></table>";$("truthTable").innerHTML=html;simulate(false);log(`Truth table generated · ${2**ins.length} combinations`)
}
function makeExpression(){
 const memo={};function expr(id,seen=new Set()){if(memo[id])return memo[id];if(seen.has(id))return"LOOP";const n=nodeBy(id);if(!n)return"?";if(n.kind==="input")return n.label;seen.add(id);const args=[];for(let i=0;i<n.inputs;i++){const w=wires.find(w=>w.to===id&&w.inputIndex===i);args.push(w?expr(w.from,new Set(seen)):"?")}let s=n.kind==="output"?args[0]:n.kind==="NOT"?`¬(${args[0]})`:n.kind==="AND"||n.kind==="NAND"?`(${args.join(" · ")})`:n.kind==="OR"||n.kind==="NOR"?`(${args.join(" + ")})`:`(${args.join(" ⊕ ")})`;if(["NAND","NOR","XNOR"].includes(n.kind))s=`¬${s}`;memo[id]=s;return s}
 const outs=nodes.filter(n=>n.kind==="output");$("expressionText").textContent=outs.length?outs.map(n=>`${n.label} = ${expr(n.id)}`).join("\n"):"No output pin found."
}
window.addEventListener("keydown",e=>{if(["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName))return;if(e.ctrlKey&&e.key.toLowerCase()==="z"){e.preventDefault();undo()}else if(e.ctrlKey&&e.key.toLowerCase()==="y"){e.preventDefault();redo()}else if(e.key==="Delete"&&selected){saveHistory();if(nodeBy(selected))deleteNode(selected);else{wires=wires.filter(w=>w.id!==selected);selected=null;render();inspect()}}else if(e.key==="Escape"){connectStart=null;setTool("select")}});
render();inspect();log("Java-powered LogicLab Pro ready. Drag a component or load a quick circuit.");
})();
