<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

type Layer = { id:number; kind:"text"|"image"; name:string; text?:string; src?:string; x:number; y:number; w:number; h:number; start:number; end:number; color:string; fontSize:number };
const props = defineProps<{ themeId:string }>();
const canvas = ref<HTMLCanvasElement|null>(null);
const layers = ref<Layer[]>([]);
const selectedId = ref<number|null>(null);
const frame = ref(0);
const duration = ref(10);
const playing = ref(false);
const title = ref("Untitled animation");
const textValue = ref("Double-click to edit");
const background = ref("#d9e2f1");
const status = ref("HTML5 editor ready");
let nextId = 1;
let raf = 0;
let lastTick = 0;
let recorder:MediaRecorder|null = null;
let chunks:Blob[] = [];
let dragOffset = {x:0,y:0};
const selected = computed(() => layers.value.find(x => x.id === selectedId.value) || null);
const seconds = computed(() => (frame.value / 30).toFixed(1));
const frameCount = computed(() => Math.max(1, Math.round(duration.value * 30)));

function draw() {
 const c=canvas.value; if(!c) return;
 const ctx=c.getContext("2d"); if(!ctx) return;
 ctx.clearRect(0,0,c.width,c.height);
 ctx.fillStyle=background.value; ctx.fillRect(0,0,c.width,c.height);
 for(const layer of layers.value){
  if(frame.value < layer.start || frame.value > layer.end) continue;
  if(layer.kind==="text"){
   ctx.save(); ctx.fillStyle=layer.color; ctx.font="bold "+layer.fontSize+"px Arial"; ctx.textBaseline="top";
   ctx.fillText(layer.text || "Text",layer.x,layer.y,layer.w); ctx.restore();
  } else if(layer.src){
   const img=new Image(); img.onload=()=>{ if(canvas.value) { const c2=canvas.value.getContext("2d"); if(c2 && frame.value>=layer.start && frame.value<=layer.end) c2.drawImage(img,layer.x,layer.y,layer.w,layer.h); } };
   img.src=layer.src;
  }
 }
 const active=selected.value;
 if(active){ ctx.save(); ctx.strokeStyle="#ee4c83"; ctx.lineWidth=2; ctx.setLineDash([6,4]); ctx.strokeRect(active.x-5,active.y-5,active.w+10,active.h+10); ctx.restore(); }
}
watch([layers,frame,background,selectedId],draw,{deep:true});
function addText(){ const item:Layer={id:nextId++,kind:"text",name:"Text",text:textValue.value,x:330,y:230,w:400,h:70,start:0,end:frameCount.value-1,color:"#25212b",fontSize:42}; layers.value.push(item); selectedId.value=item.id; status.value="Text layer added"; }
function addImage(e:Event){ const file=(e.target as HTMLInputElement).files?.[0]; if(!file)return; const reader=new FileReader(); reader.onload=()=>{const src=String(reader.result); const img=new Image(); img.onload=()=>{const scale=Math.min(420/img.width,360/img.height,1); const item:Layer={id:nextId++,kind:"image",name:file.name,src,x:270,y:120,w:img.width*scale,h:img.height*scale,start:0,end:frameCount.value-1,color:"#fff",fontSize:32}; layers.value.push(item); selectedId.value=item.id; status.value="Image added";}; img.src=src;}; reader.readAsDataURL(file); (e.target as HTMLInputElement).value=""; }
function updateSelected(key:keyof Layer,value:any){ if(!selected.value)return; (selected.value as any)[key]=value; draw(); }
function removeSelected(){ if(selectedId.value===null)return; layers.value=layers.value.filter(x=>x.id!==selectedId.value); selectedId.value=null; draw(); }
function pointerDown(e:PointerEvent){const c=canvas.value;if(!c)return;const r=c.getBoundingClientRect();const x=(e.clientX-r.left)*c.width/r.width;const y=(e.clientY-r.top)*c.height/r.height;const hit=[...layers.value].reverse().find(l=>frame.value>=l.start&&frame.value<=l.end&&x>=l.x&&x<=l.x+l.w&&y>=l.y&&y<=l.y+l.h);selectedId.value=hit?.id??null;if(hit){dragOffset={x:x-hit.x,y:y-hit.y};c.setPointerCapture(e.pointerId);}draw();}
function pointerMove(e:PointerEvent){if(!(e.buttons&1)||!selected.value||!canvas.value)return;const r=canvas.value.getBoundingClientRect();const x=(e.clientX-r.left)*canvas.value.width/r.width;const y=(e.clientY-r.top)*canvas.value.height/r.height;selected.value.x=Math.max(0,Math.min(960-selected.value.w,x-dragOffset.x));selected.value.y=Math.max(0,Math.min(540-selected.value.h,y-dragOffset.y));draw();}
function tick(now:number){if(!playing.value)return;if(!lastTick)lastTick=now;if(now-lastTick>=1000/30){frame.value=(frame.value+1)%frameCount.value;lastTick=now;}draw();raf=requestAnimationFrame(tick);}
function play(){if(playing.value)return;playing.value=true;lastTick=0;raf=requestAnimationFrame(tick);}
function pause(){playing.value=false;cancelAnimationFrame(raf);}
function saveProject(){const data={version:1,title:title.value,themeId:props.themeId,duration:duration.value,background:background.value,layers:layers.value};const blob=new Blob([JSON.stringify(data)],{type:"application/json"});download(blob,(title.value||"animation")+".json");status.value="Project downloaded";}
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function loadProject(e:Event){const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const d=JSON.parse(String(reader.result));title.value=d.title||"Untitled animation";duration.value=d.duration||10;background.value=d.background||"#d9e2f1";layers.value=Array.isArray(d.layers)?d.layers:[];nextId=Math.max(0,...layers.value.map(x=>x.id))+1;frame.value=0;status.value="Project loaded";}catch{status.value="Could not read project file";}};reader.readAsText(file);(e.target as HTMLInputElement).value="";}
function exportVideo(){const c=canvas.value;if(!c||!("captureStream" in c)||typeof MediaRecorder==="undefined"){status.value="Video export is not supported by this browser";return;}pause();frame.value=0;draw();const stream=c.captureStream(30);const mime=MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm";chunks=[];try{recorder=new MediaRecorder(stream,{mimeType:mime});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{download(new Blob(chunks,{type:"video/webm"}),(title.value||"animation")+".webm");stream.getTracks().forEach(t=>t.stop());status.value="Video exported";};recorder.start();let f=0;const step=()=>{if(!recorder||recorder.state==="inactive")return;frame.value=f++;draw();if(f>=frameCount.value){recorder.stop();recorder=null;return;}setTimeout(step,1000/30);};step();status.value="Exporting video…";}catch(err){stream.getTracks().forEach(t=>t.stop());status.value="Export failed: "+String(err);}}
onMounted(async()=>{await nextTick();draw();});
onBeforeUnmount(()=>{pause();if(recorder&&recorder.state!=="inactive")recorder.stop();});
</script>

<template>
 <section class="html5-editor">
  <header class="topbar"><div class="brand"><span class="brand-dot"></span><b>Wrapper Offline</b><small>HTML5 Studio</small></div><input v-model="title" class="project-title" aria-label="Project name"><div class="top-actions"><button @click="saveProject">Save project</button><label class="file-btn">Open project<input type="file" accept=".json,application/json" @change="loadProject" hidden></label><button class="primary" @click="exportVideo">Export video</button></div></header>
  <div class="workspace">
   <aside class="toolbox"><h3>Tools</h3><button @click="addText">＋ Add text</button><label class="tool-upload">▧ Add image<input type="file" accept="image/*" @change="addImage" hidden></label><label class="field-label">Stage background<input type="color" v-model="background"></label><div class="hint">Drag objects on the stage to position them.</div><template v-if="selected"><hr><h3>Selected layer</h3><label class="field-label">Name<input v-model="selected.name"></label><template v-if="selected.kind==='text'"><label class="field-label">Text<textarea v-model="selected.text" rows="3"></textarea></label><label class="field-label">Text color<input type="color" :value="selected.color" @input="updateSelected('color',($event.target as HTMLInputElement).value)"></label><label class="field-label">Size<input type="range" min="12" max="100" :value="selected.fontSize" @input="updateSelected('fontSize',Number(($event.target as HTMLInputElement).value))"></label></template><button class="danger" @click="removeSelected">Delete layer</button></template></aside>
   <main class="stage-area"><div class="stage-wrap"><canvas ref="canvas" width="960" height="540" @pointerdown="pointerDown" @pointermove="pointerMove"></canvas></div><div class="transport"><button @click="frame=0;pause()">|◀</button><button v-if="!playing" class="primary" @click="play">▶ Play</button><button v-else @click="pause">Ⅱ Pause</button><button @click="frame=Math.min(frame+1,frameCount-1);pause()">▶|</button><span>{{seconds}}s / {{duration}}s</span><label>Duration <input type="number" min="1" max="120" v-model.number="duration"> sec</label></div></main>
  </div>
  <footer class="timeline"><div class="timeline-head"><b>Timeline</b><span>30 FPS</span><span>Frame {{frame}} / {{frameCount}}</span></div><input class="scrubber" type="range" min="0" :max="frameCount-1" v-model.number="frame" @input="pause"><div class="tracks"><div v-for="layer in layers" :key="layer.id" class="track" :class="{active:selectedId===layer.id}" @click="selectedId=layer.id"><span>{{layer.name}}</span><div class="clip" :style="{left:(layer.start/frameCount*100)+'%',width:((layer.end-layer.start+1)/frameCount*100)+'%'}"></div></div><div v-if="!layers.length" class="empty-track">Add text or images to start building your animation.</div></div></footer>
  <div class="statusbar">{{status}} <span>HTML5 • No Flash required</span></div>
 </section>
</template>

<style scoped>
.html5-editor{height:100%;min-height:0;display:flex;flex-direction:column;background:#211d29;color:#f5f1f8;font:14px Arial,sans-serif;overflow:hidden}.topbar{height:54px;flex:none;display:flex;align-items:center;gap:18px;padding:0 16px;background:#302a39;border-bottom:1px solid #494052}.brand{display:flex;align-items:center;gap:9px;white-space:nowrap}.brand small{color:#c5b9ce;margin-left:5px}.brand-dot{width:10px;height:10px;border-radius:50%;background:#e85b91}.project-title{min-width:80px;max-width:260px;flex:1;background:#211d29;border:1px solid #50475a;color:white;border-radius:5px;padding:8px}.top-actions{display:flex;gap:8px}.html5-editor button,.file-btn{border:1px solid #5a5065;background:#3a3343;color:#fff;padding:8px 12px;border-radius:5px;cursor:pointer;font-size:13px}.html5-editor button.primary{background:#d94d83;border-color:#d94d83}.workspace{display:flex;flex:1;min-height:0}.toolbox{width:210px;flex:none;padding:14px;background:#2a2532;border-right:1px solid #494052;overflow:auto}.toolbox h3{font-size:13px;margin:4px 0 12px;color:#e6dce9}.toolbox>button,.tool-upload{display:block;width:100%;box-sizing:border-box;text-align:left;margin:7px 0}.tool-upload{border:1px solid #5a5065;background:#3a3343;padding:9px 12px;border-radius:5px;cursor:pointer}.field-label{display:flex;flex-direction:column;gap:6px;margin:14px 0;color:#cfc4d6;font-size:12px}.field-label input:not([type=color]):not([type=range]),.field-label textarea{width:100%;box-sizing:border-box;background:#1d1924;color:white;border:1px solid #51475b;border-radius:4px;padding:7px}.field-label input[type=color]{width:100%;height:30px}.hint{font-size:12px;line-height:1.5;color:#a99daf;margin-top:16px}.toolbox hr{border:0;border-top:1px solid #51475b;margin:16px 0}.danger{border-color:#a9435d!important;color:#ffb5c6!important}.stage-area{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:18px;overflow:auto;background:#19161f}.stage-wrap{width:min(100%,960px);aspect-ratio:16/9;background:#d9e2f1;box-shadow:0 5px 25px #0008}.stage-wrap canvas{width:100%;height:100%;display:block;touch-action:none}.transport{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.transport span{color:#cfc4d6;margin:0 10px}.transport label{color:#cfc4d6;font-size:12px}.transport input{width:58px;background:#2b2532;color:white;border:1px solid #51475b;padding:5px}.timeline{height:165px;flex:none;background:#292431;border-top:1px solid #51475b;padding:10px 14px;overflow:auto}.timeline-head{display:flex;gap:18px;align-items:center;color:#d8cddd;font-size:12px}.timeline-head b{font-size:13px;color:white}.scrubber{width:100%;margin:10px 0}.track{height:30px;position:relative;background:#211d29;border:1px solid #484052;border-radius:3px;margin:4px 0;overflow:hidden;cursor:pointer}.track.active{border-color:#e85b91}.track>span{position:relative;z-index:1;display:inline-block;padding:7px 9px;font-size:11px}.clip{position:absolute;top:3px;bottom:3px;background:#a74c79;border-radius:3px;opacity:.8}.empty-track{color:#a99daf;padding:16px;font-size:12px}.statusbar{height:24px;flex:none;padding:4px 12px;box-sizing:border-box;background:#17141c;color:#b9aebe;font-size:11px}.statusbar span{float:right}/* Phone and compact landscape layouts: keep the stage usable instead of
   squeezing the desktop sidebar, canvas and timeline into one row. */
@media(max-width:900px){
 .topbar{height:auto;min-height:48px;flex-wrap:wrap;gap:8px;padding:7px 10px}
 .project-title{max-width:none;min-width:100px}
 .top-actions{display:flex;gap:6px;flex-wrap:wrap}
 .top-actions button,.file-btn{min-height:42px;padding:9px 11px}
 .workspace{min-height:0}
 .toolbox{width:160px;padding:10px}
 .stage-area{padding:8px;gap:8px}
 .timeline{height:125px;padding:8px 10px}
}
@media(max-width:700px) and (orientation:portrait){
 .workspace{flex-direction:column}
 .toolbox{width:auto;max-height:155px;flex:none;display:flex;align-items:center;gap:8px;overflow-x:auto;overflow-y:hidden;padding:8px}
 .toolbox h3,.toolbox .hint,.toolbox hr{display:none}
 .toolbox>button,.tool-upload{width:auto;min-width:max-content;margin:0}
 .toolbox .field-label{min-width:115px;margin:0}
 .toolbox .field-label input[type=color]{width:100%;height:34px}
 .toolbox .field-label input:not([type=color]):not([type=range]),.toolbox .field-label textarea{max-width:130px}
 .stage-area{flex:1;min-height:180px;overflow:auto}
 .stage-wrap{width:min(100%,calc((100dvh - 360px)*16/9));max-height:calc(100dvh - 360px);min-width:0}
 .transport{justify-content:center}
 .timeline{height:115px}
 .statusbar{height:24px}
}
@media(max-height:600px) and (orientation:landscape){
 .topbar{min-height:42px;height:42px;flex-wrap:nowrap;padding:3px 8px;gap:8px}
 .brand small{display:none}
 .top-actions button,.file-btn{min-height:34px;padding:5px 8px}
 .workspace{flex-direction:column}
 .toolbox{width:auto;height:58px;max-height:58px;flex:none;display:flex;align-items:center;gap:8px;overflow-x:auto;overflow-y:hidden;padding:5px 8px}
 .toolbox h3,.toolbox .hint,.toolbox hr{display:none}
 .toolbox>button,.tool-upload{width:auto;min-width:max-content;margin:0;padding:7px 10px}
 .toolbox .field-label{min-width:105px;margin:0;flex-direction:row;align-items:center;white-space:nowrap}
 .toolbox .field-label input[type=color]{width:38px;height:30px}
 .stage-area{flex:1;min-height:0;flex-direction:row;padding:4px;gap:8px;overflow:hidden}
 .stage-wrap{width:auto;height:100%;max-height:calc(100dvh - 190px);max-width:calc((100dvh - 190px)*16/9);aspect-ratio:16/9;flex:none}
 .stage-wrap canvas{width:100%;height:100%}
 .transport{max-width:210px;justify-content:center;gap:5px}
 .transport span{margin:0 3px}
 .timeline{height:72px;padding:5px 8px}
 .timeline-head{gap:10px}
 .scrubber{margin:4px 0}
 .track{height:20px;margin:2px 0}
 .track>span{padding:3px 7px}
 .statusbar{height:22px;padding:3px 8px}
}
@media(max-width:420px) and (orientation:portrait){
 .top-actions{width:100%;justify-content:space-between}
 .top-actions button,.file-btn{flex:1;text-align:center;font-size:12px}
 .toolbox{max-height:130px}
 .stage-wrap{width:min(100%,calc((100dvh - 335px)*16/9));max-height:calc(100dvh - 335px)}
}
</style>