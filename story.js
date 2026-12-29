
const images={"transcript":"assets/story/db9626fc63b0.webp","usb":"assets/story/cc61d0f77b8f.webp","case":"assets/story/1503f883e728.webp","recorder":"assets/story/983c812702f9.webp","battery":"assets/story/5a9e25be5f5e.webp","board":"assets/story/9c43b0c5ba77.webp","tool":"assets/story/16a55bf67622.webp","suv":"assets/story/91fe424e308f.webp","note":"assets/story/8bb6410eb3e7.webp"};const cardImages={"transcript":"assets/story/570a4f5da7be.webp","usb":"assets/story/bedf252ecfe7.webp","case":"assets/story/d212ee373817.webp","recorder":"assets/story/310af7b59d13.webp","battery":"assets/story/738979962446.webp","board":"assets/story/c2ba8aaf288a.webp","tool":"assets/story/27254b6791f2.webp","suv":"assets/story/dca390d41942.webp","note":"assets/story/1ff12974ee1b.webp"};
const locations={"case":"assets/story/b13b6fede08e.jpg","note":"assets/story/9ab10f5aa8be.jpg","suv":"assets/story/94d3bca4d898.jpg","usb":"assets/story/047d2fd49c7e.jpg","transcript":"assets/story/b134df4f52b3.jpg","recorder":"assets/story/dda26cfa3906.jpg"};
let activeGuide=null, currentPin=null, mapBasePercent=100;
const referenceUrl=id=>'assets/story/locations/'+id+'.webp';
const woodsLandmarks=[['Sawmill · lakeside',433,336],['Old Sawmill',773,276],['EMERCOM camp',572,418],['Mountain Stash',583,268],['Scav Bunker',312,103],['Sunken Village',510,109],['Friendship Bridge',387,55],['Bridge V-Ex',792,169],['Eastern Rocks',789,345],['USEC Checkpoint',304,326],['Scav House',186,426],['Outskirts',231,479],['Old Railway Depot',784,391],['UN Roadblock',792,441],['ZB-016',701,343],['Dead Man’s Place',333,432],['ZB-014',182,363]];
const locationPins={
 '617ebbb730e00491':[146/1100,481/619,.05,'Pier door'],
 woods:[618/960,325/494,.035,'Downed plane'],
 wagon:[176/960,288/540,.027,'G-Wagon · search area'],
 port:[804/960,245/540,.061,'Port approach'],
 reserve:[.737,.335,.125,'Helicopter and barracks']
};
function setChoices(select,names,onchange){
 select.replaceChildren(...names.map((name,i)=>new Option(name,String(i))));
 select.hidden=names.length<2;
 select.onchange=()=>onchange(Number(select.value));
}
function credit(link,title){
 const a=document.createElement('a');a.href=link;a.textContent=title;a.target='_blank';a.rel='noopener';return a;
}
function displayLocationMap(index){
 const id=activeGuide.maps[index],name=activeGuide.labels[index],img=$('shoreline-map');
 const coast=id==='wagon'||id==='port', asset=locationMedia[id];
 img.width=coast?5760:asset.width;img.height=coast?3240:asset.height;
 img.alt=name;img.src=coast?'assets/story/shoreline-re3mr.png':referenceUrl(id);
 currentPin=locationPins[id];
 const surface=$('map-surface'),marker=surface.querySelector('.wagon-marker');marker.hidden=!currentPin;
 if(currentPin){
  const [x,y,width,label]=currentPin;
  Object.assign(marker.style,{left:x*100+'%',top:y*100+'%',width:width*100+'%'});
  marker.firstElementChild.textContent=label;
 }
 surface.querySelector('.depot-route')?.remove();
 if(id==='89f53ba6cce8ca40'){
  const route=new Image();
  route.className='depot-route';route.alt='Approximate route from the Seaport Terminal weapon box through the D3 service passage to the fuel depot gate.';
  route.src='assets/story/terminal-depot-route.svg';surface.append(route);
 }
 surface.querySelectorAll('.landmark').forEach(el=>el.remove());
 if(id==='woods')woodsLandmarks.forEach(([name,x,y],i)=>{
  const dot=document.createElement('span');dot.className='landmark'+(i>=4?' secondary':'');
  dot.style.left=x/960*100+'%';dot.style.top=y/494*100+'%';
  const tag=document.createElement('span');tag.textContent=name;dot.append(tag);surface.append(dot);
 });
 const credits=document.querySelector('.map-credit');
 credits.replaceChildren(document.createTextNode(name+' · '));
 if(currentPin && id!=='617ebbb730e00491'){
  credits.append(credit(coast?'https://re3mr.com/shoreline/':asset.credit,'RE3MR'),' · Objective marked · ',credit('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0'));
 }else credits.append(credit(asset.credit,'Annotated map and credits'));
 if(id==='89f53ba6cce8ca40')credits.append(' · Yellow line: Seaport Terminal → D3 service passage (use the keycard) → fuel depot gate. Approximate route.');
 const viewport=$('map-window');
 const maxHeight=parseFloat(getComputedStyle(viewport).maxHeight);
 mapBasePercent=Math.min(100,100*(maxHeight-2)*img.width/img.height/Math.max(1,viewport.clientWidth));
 zoomInspection(1);viewport.scrollTo(0,0);
}
const itemLocationLabels = {
 case:'Armored case behind the cockpit', note:'Kerman’s note on the pilot’s seat', suv:'G-Wagon flash drive on the running board',
 usb:'Elektronik’s flash drive on the shelf', transcript:'Crew transcript under the mattress', recorder:'Flight recorder near the tail'
};
function inspectItem(a){
 activeGuide=stepLocationGuides[a.id];currentPin=null;
 $('inspect-name').textContent=a.title;
 const item=$('inspect-item');item.parentElement.hidden=!a.img;
 if(a.img){item.src=images[a.img];item.alt=a.title}
 const photos=[];
 if(locations[a.img])photos.push({url:locations[a.img],label:itemLocationLabels[a.img]});
 for(const id of activeGuide?.photos||[])photos.push({url:referenceUrl(id),label:locationPhotoLabels[id],source:locationMedia[id].credit});
 function selectPhoto(index){
  const photo=photos[index];$('location-image').src=photo.url;$('location-image').alt=a.title+' · '+photo.label;
  $('photo-credit').replaceChildren(...(photo.source?[credit(photo.source,'Photo and credits')]:[]));
 }
 $('inspect-place').querySelector('h3').textContent=photos.length===1?photos[0].label:'In-raid location';
 $('inspect-place').hidden=!photos.length;
 setChoices($('photo-choice'),photos.map(p=>p.label),selectPhoto);
 if(photos.length)selectPhoto(0);
 $('inspection').showModal();
 const mapped=Boolean(activeGuide);
 $('inspection-views').hidden=!mapped||!(photos.length||a.img);
 selectInspectionView(mapped);
 if(mapped){setChoices($('map-choice'),activeGuide.labels,displayLocationMap);displayLocationMap(0)}
 $('inspection').scrollTop=0;
}


const stages=[
["Find the crash site","Woods · East of the sawmill","Investigate the wreck","Find the downed aircraft between the old sawmill and the EMERCOM camp. Ask Prapor, Therapist, Skier, Mechanic and Jaeger about it. Reach Prapor loyalty 2 if your journal shows that gate."],
["Trace the G-Wagon","Shoreline · Tunnel extract","Search the driver’s side","Look along the black SUV’s running board, near the left wheels. Extract with the drive and give it to Prapor. Wait for his reply.",[["suv","G-Wagon flash drive","Driver’s side of the SUV by Tunnel."]],"Optional lead · Therapist charges $2,000 for the SUV’s location. You can go straight to Tunnel."],
["Move the flight recorder","Woods → Shoreline · Fisher’s Island","Deliver the recorder","Search the torn rear fuselage on Woods. Extract, then take the recorder into Shoreline and stash it in the island cabin’s room with the missing wall.",[["recorder","Crashed plane’s flight recorder","Right side of the break near the tail."]]],
["Supply the repairs","Prapor · Trader hand-in","Deliver found-in-raid parts","Give Prapor the following supplies, then check back after he hears from Elektronik.",[["tool","2 × Toolset","Found in raid or crafted at Workbench 1."],["battery","3 × Rechargeable battery","Found in raid or crafted at Workbench 2."],["board","5 × Printed circuit board","Found in raid or crafted at Workbench 1."]]],
["Search the Chairman’s house","Shoreline · Northwest swamp village","Bring both finds to Prapor","Head to the lone house near Path to Lighthouse. Enter the room with the overturned bed. Both items are in this room. Extract and hand them to Prapor.",[["transcript","Plane crew transcript","Under the mattress of the overturned bed."],["usb","Elektronik’s secure flash drive","On top of the shelf beside the bed."]]],
["Answer Prapor","Prapor · After the hand-in","Return when Prapor is ready","After Prapor studies the transcript, he asks if you read it. Saying yes earns another payout. Saying no leaves you with the original hand-in reward. Both answers lead back to the plane."],
["Recover the armored case","Woods · Front of the wreck","Search behind the cockpit","Climb the airstairs and look on the floor behind the pilot’s position. Extract with the case before speaking to Prapor.",[["case","Armored case","Floor behind the cockpit, partly hidden by debris."]],"Optional clue · Read Mr. Kerman’s note on the pilot’s seat."],
["Decide who keeps the case","Prapor · Falling Skies finale","Record your in-game choice","In Prapor’s plane dialogue, choose what to do with the case."],
["Follow up with Kerman","The Ticket · Intelligence Center level 1","Contact Kerman",""],
["Answer Kerman’s offer","The Ticket · After opening the case","Record the activation decision","Once you have Kruglov’s RFID keycard and have read its manual, Kerman offers to activate it. This decision closes ending routes. Record the answer you actually gave."]];
const cases={hand_over:"Handed the case to Prapor",keep_case:"Kept the case"};
const offers=["Unknown or undecided","Accepted activation","Refused activation"];
const caseOptions=[
 {id:'hand_over',title:'Hand over the case',reward:'Man of His Word · ₽1,000,000 · 80,000 XP'},
 {id:'keep_case',title:'Keep the case',reward:'Just Business · 80,000 XP · −0.7 Prapor rep'}
];
function normalizeCase(value){
 if([1,2,'1','2','deny_then_hand_over','hand_over'].includes(value))return 'hand_over';
 if([3,'3','keep_case'].includes(value))return 'keep_case';
 return 0;
}
const unknownCase='Case ownership is unknown. Check your journal for the next assignment.';

const activationEffects=['',
'Survivor closes. Search the safe in Kruglov’s office R22 in The Lab for the master keycard. Bring a black Labs keycard with at least two uses. Later, Mechanic asks for 40 physical bitcoins. Subsequent choices determine Fallen, Debtor or Savior.',
'Only Survivor remains. Test the card at the Shoreline Terminal intercom, then seek Prapor’s help. His later fee is ₽300,000,000 if you handed over the case or ₽500,000,000 if you kept it.'];
const transcriptReward='Initial hand-in · ₽300,000 for giving both items to Prapor.';
function endingNames(text){
 const fragment=document.createDocumentFragment();
 for(const part of text.split(/(\b(?:Survivor|Fallen|Savior|Debtor)\b)/g)){
  if(!['Survivor','Fallen','Savior','Debtor'].includes(part)){fragment.append(part);continue}
  const label=document.createElement('b');label.className='ending-'+part.toLowerCase();label.textContent=part;fragment.append(label);
 }
 return fragment;
}
function outcomeLines(rows){const box=document.createElement('div');box.className='branch-info';for(const [label,text] of rows){const line=document.createElement('p');const labelEl=document.createElement('strong');labelEl.textContent=label+' — ';line.append(labelEl,endingNames(text));box.append(line)}return box}

const $=id=>document.getElementById(id),key="tarkov-story-design-v1";
let s={stage:0,case:0,offer:0,picks:{}},storageOK=true;
try{const old=JSON.parse(localStorage.getItem(key));if(old&&Number.isInteger(old.stage)&&old.stage>=0&&old.stage<=10)s={...s,...old}}catch{storageOK=false}
const savedCase=normalizeCase(s.case);
if(s.case!==savedCase){s.case=savedCase;store()}
const A=(id,title,how,done,img='',type='Action')=>({id,title,how,done,img,type});
const trader=name=>A('ask-'+name,'Ask '+name+' about the aircraft','Open '+name+'’s trader dialogue and choose the topic about the downed plane.','Count this conversation once '+name+' has answered the plane question.');
const exitRaid=(id,item)=>A(id,'Extract with '+item,'Use an available PMC extract while carrying '+item+'. If you lose it, revisit its pickup spot.','Back in the menu, the quest item is available for the next objective.');
const hand=(id,name,img)=>A(id,'Hand in '+name,'Open Prapor’s hand-in for '+name+' and confirm the transfer.','The hand-in for '+name+' is complete in your story journal.',img);
const waits={
  'suv-wait':['30–60 minutes','After handing over the G-Wagon drive, return to Prapor and ask about the plane.','His next assignment sends you to Woods for the flight recorder.'],
  'parts-wait':['3–5 hours','After delivering the last repair supply, return to Prapor and ask about the recorder.','His next lead points to the Chairman’s house on Shoreline.'],
  'read-wait':['1–3 hours','After handing in both items, return to Prapor and reopen the plane dialogue.','You’re ready when Prapor asks if you read the transcript.']
};
function waitFor(id){const [duration,instructions,hint]=waits[id];return A(id,'Wait for Prapor',instructions,hint,'','Time gate: '+duration)}
const parts=(id,name,count,station,img,craftTime)=>A(id,'Gather '+count+' × '+name,'Keep found-in-raid items or craft them at Workbench '+station+'.','The items need the found-in-raid checkmark for this hand-in.',img,'Optional craft: '+craftTime);
const groups=[
[
['Locate the aircraft',[A('wreck','Approach the downed plane','On eastern Woods, look between the old sawmill and the EMERCOM camp. Walk up to the aircraft wreck.','Look for the completed plane-location objective in your Falling Skies journal.')]],
['Trader access',[A('loyalty','Reach loyalty level 2 with Prapor.','','')]],
['Question the traders · any order',['Prapor','Therapist','Skier','Mechanic','Jaeger'].map(trader)]
],[
['Optional lead',[A('hint','Buy Therapist’s SUV tip','Ask Therapist about the G-Wagon. Check this optional entry if you buy her directions.','You can still collect the drive if you skip her tip.','','Optional')]],
['Find the SUV',[A('wagon','Locate the black G-Wagon','On Shoreline, follow the road to Tunnel extract. Find the black SUV by the tunnel entrance.','You can see the driver-side running board beside the left wheels.')]],
['Recover the drive',[A('suv-get','Pick up the G-Wagon flash drive','On Shoreline, find the black G-Wagon by Tunnel extract. Take the USB from the driver-side running board near the left wheels and extract with it.','Look for the G-Wagon drive in your quest inventory.','suv')]],
['Leave Shoreline',[exitRaid('suv-out','the G-Wagon drive')]],
['Deliver the evidence',[A('suv-in','Give the G-Wagon flash drive to Prapor','Delivery starts the wait for the flight recorder assignment.','')]],
['Wait for the next assignment',[waitFor('suv-wait','the flight recorder')]]
],[
['Recover the recorder',[A('rec-get','Take the flight recorder','Return to the Woods wreck. Search the right side of the torn fuselage near the tail.','Look for the flight recorder in your quest inventory.','recorder')]],
['Leave Woods',[exitRaid('rec-out','the recorder')]],
['Reach the drop site',[A('island','Find the island cabin','On Shoreline, cross to Fisher’s Island near Tunnel. Enter the ruined cabin and look for the room missing an exterior wall.','The placement prompt appears with the recorder in your quest inventory.')]],
['Make the drop',[A('stash','Stash the flight recorder','Extract from Woods with the recorder. On Shoreline, cross to Fisher’s Island near Tunnel. In the cabin’s room with the missing wall, hold the placement prompt until it finishes.','Your journal marks the island drop complete.','','Placement: ~5 seconds')]],
['Report back',[A('visit','Visit Prapor','Return to Prapor’s dialogue and ask about the recorder.','Prapor now accepts the repair supplies.')]]
],[
['Collect the repair supplies · any order',[parts('tool-get','Toolset',2,1,'tool','~8 min each'),parts('battery-get','Rechargeable battery',3,2,'battery','1 h 13 min per 2 with a powerbank'),parts('board-get','Printed circuit board',5,1,'board','33 min per 2 with a DVD drive')]],
['Trader hand-in',[A('repairs-in','Hand the repair supplies to Prapor','Submit the found-in-raid supplies through Prapor’s hand-in screen.','The wait for Elektronik’s lead starts with the last delivery.')]],
['Wait for Elektronik’s lead',[waitFor('parts-wait','the transcript and Elektronik’s drive')]]
],[
['Reach the house',[A('house','Find the Chairman’s house','Travel to the lone house in Shoreline’s northwest swamp village, near Path to Lighthouse. Look inside for the overturned bed.','You have located the bedroom with the overturned bed and the shelf beside it.')]],
['Collect both pieces · any order',[A('paper-get','Recover the plane crew transcript','In the lone house near the northwest Shoreline swamp and Path to Lighthouse, look under the overturned bed’s mattress. Extract with the document.','Look for the plane crew transcript in your quest inventory.','transcript'),A('usb-get','Recover Elektronik’s secure flash drive','At the Chairman’s house near the northwest swamp, search the top of the shelf beside the overturned bed. Extract with the drive.','The quest inventory lists this drive under Elektronik’s name.','usb')]],
['Leave Shoreline',[exitRaid('intel-out','the evidence you collected')]],
['Trader hand-in',[A('intel-in','Give both pieces of evidence to Prapor','Submit the transcript and flash drive through Prapor’s hand-in screen.','Prapor pays the initial reward once he has both pieces.')]]
],[
['Wait for the interview',[waitFor('read-wait','whether you read the transcript')]],
['Answer his question',[A('read-answer','Open the transcript conversation','In Prapor’s trader dialogue, return to the plane topic. He asks if you read the transcript.','','','Dialogue choice')]]
],[
['Return to the aircraft',[A('cockpit','Reach the cockpit','On eastern Woods, return to the same wreck. Climb the airstairs into the front of the aircraft.','You are inside the forward fuselage behind the pilot’s position.')]],
['Recover the case',[A('case-get','Pick up the armored case','At the Woods wreck, climb the airstairs. Take the case from the floor behind the cockpit and extract with it.','Look for the armored case in your quest inventory.','case')]],
['Optional clue',[A('pilot-note','Read Mr. Kerman’s note','Check the pilot’s seat beside the case pickup. Inspect the note if you want the extra clue.','The case decision is available even if you leave the note behind.','note','Optional')]],
['Leave Woods',[exitRaid('case-out','the armored case')]]
],[
['Settle the case',[A('case-talk','Return to Prapor','Open his dialogue about the armored case once you are out of Woods.','Prapor is asking what happened to the case.')]]
]];
for(let i=0;i<groups.length;i++)groups[i]=groups[i].map(([label,entries])=>[label,entries.filter(a=>!["suv-out","rec-out","intel-out","case-out","wagon","house","cockpit","island","case-talk"].includes(a.id))]).filter(g=>g[1].length);
const headings=['Investigate the wreck','Trace the G-Wagon','Deliver the recorder','Supply the repairs','Recover the Chairman’s house evidence','Answer Prapor','Recover the armored case','Decide who keeps the case'];
function ticketGroups(path){
 const step=(id,title,how,type='Action')=>A('ticket-'+id,title,how,'','',type);
 const opening=['Contact Mr. Kerman',[
  step('center','Get Intelligence Center level 1','Check the Intelligence Center in your hideout. If it is already built, check this step.'),
  step('contact','Contact Kerman on the laptop','Start the conversation on the Intelligence Center laptop. After the wait, reopen the laptop for Kerman’s reply.','Time gate: 2–6 hours')
 ]];
 const recovery=['Recover the case through Lightkeeper',[
  step('reply','Get Kerman’s lead on Lighthouse','If Kerman cuts the conversation short, reopen the laptop when he is ready to speak.','Conditional wait: duration unconfirmed'),
  step('camp','Locate the camp of Prapor’s men','Search Lighthouse for the camp described by Kerman.'),
  step('note','Read the note at the camp','Inspect the note and read it in your Handbook.'),
  step('report','Report the discovery to Kerman','Use the Intelligence Center laptop.'),
  step('access','Gain access to Lightkeeper','If you already have access, check this step. Otherwise follow Mechanic’s Lightkeeper access quests.'),
  step('visit','Speak to Lightkeeper','Visit him on Lighthouse to discuss the missing case.'),
  step('folders','Deliver three TerraGroup Blue Folders','Bring all three to Lightkeeper on Lighthouse.'),
  step('flare','Fire a yellow flare at ULTRA','Use the main entrance on Interchange. Do the next objective in this raid.'),
  step('kills','Eliminate 15 targets on Interchange','Complete the kills in the same raid as the flare.'),
  step('recover','Collect the case from Lightkeeper','Return to Lightkeeper after the Interchange assignment.')
 ]];
 const open=['Open the case',[
  step('mechanic','Ask Mechanic how to open the case','Open Mechanic’s trader dialogue and ask how to unlock the armored case.'),
  step('jammer','Retrieve the experimental signal jammer','Find the device in The Lab and extract with it.'),
  step('recipe','Speak to Mechanic about the jammer','Return to his trader dialogue to unlock the case recipe.'),
  step('unlock','Unlock the armored case','Start the craft at the Workbench and keep the hideout powered.','Craft time: 25–56 hours'),
  step('unpack','Unpack the unlocked case','In your stash, use Unpack to obtain Kruglov’s RFID keycard.'),
  A('ticket-manual','Read the RFID card instructions','Open the RFID card manual in your Handbook.','Collect the manual from your system mail.'),
  step('return','Contact Kerman about the keycard','Return to the Intelligence Center laptop. His activation offer is the next decision.')
 ]];
 if(!path)return [opening];
 return path==='hand_over'?[opening,recovery,open]:[opening,open];
}
const sideNames=Object.keys(sideChapters);
let viewedRoute=null;
function activePage(){const pages=storyRoute();return pages.find(p=>p.id===viewedRoute)||pages.find(p=>p.id===s.journey?.page)||pages[0]}
function actionGroups(i){
 if(i>=11)return sideRows(sideNames[i-11]);
 if(i===10)return activePage()?.groups||[];
 return i===8?ticketGroups(s.case):groups[i]
}
function actions(i){return actionGroups(i).flatMap(g=>g[1])}
function required(i){return actions(i).filter(a=>a.type!=='Optional')}
function migrate(){if(s.actions)return;s.actions={};for(let i=0;i<Math.min(8,s.stage);i++)for(const a of required(i))s.actions[a.id]=true;
const previous={suv:'suv-get',recorder:'rec-get',tool:'tool-get',battery:'battery-get',board:'board-get',transcript:'paper-in',usb:'usb-in',case:'case-get'};
for(const [old,id] of Object.entries(previous))if(s.picks[old])s.actions[id]=true;store()}
function writeTimedText(el,text){
  el.replaceChildren();
  for(const part of text.split(/(\[(?:estimated|verified) [^\]]+\])/g)){
    if(part.startsWith('[estimated ')||part.startsWith('[verified ')){const timing=document.createElement('span');timing.className='timing';timing.textContent=part;el.append(timing)}
    else el.append(part)
  }
}

const pressMute=document.getElementById('mute-press');
const pressPreference='falling-skies-press-muted';
try{pressMute.checked=localStorage.getItem(pressPreference)==='true'}catch{}

let pressContext,stampNoise;
const pressVoices=new Map();
function stopPress(id){
 const voice=pressVoices.get(id);if(!voice)return;pressVoices.delete(id);
 for(const source of voice.sources){try{source.stop()}catch{}source.disconnect()}
 voice.output?.disconnect()
}
pressMute.onchange=()=>{try{localStorage.setItem(pressPreference,String(pressMute.checked))}catch{}if(pressMute.checked)for(const id of pressVoices.keys())stopPress(id)};
async function playStampSound(input){
 const id=input.dataset.action;stopPress(id);if(!input.checked||pressMute.checked)return;
 const voice={sources:[]};pressVoices.set(id,voice);
 try{
 const ctx=pressContext??=new AudioContext();await ctx.resume();
 if(pressVoices.get(id)!==voice||!input.isConnected||pressMute.checked)return;
 if(!stampNoise){stampNoise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=stampNoise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}
 const base=ctx.currentTime;voice.output=ctx.createGain();voice.output.gain.value=.73;voice.output.connect(ctx.destination);
 function layer(type,offset,duration,pitch,filter,envelope){
 const start=base+offset,end=start+duration,source=type==='noise'?ctx.createBufferSource():ctx.createOscillator();
 if(type==='noise')source.buffer=stampNoise;else{source.type=type;source.frequency.setValueAtTime(pitch[0],start);if(pitch[1])source.frequency.exponentialRampToValueAtTime(pitch[1],end)}
 let node=source;if(filter){const f=ctx.createBiquadFilter();f.type=filter[0];f.frequency.setValueAtTime(filter[1],start);if(filter[2])f.frequency.exponentialRampToValueAtTime(filter[2],end);f.Q.value=filter[3];node.connect(f);node=f}
 const gain=ctx.createGain();gain.gain.setValueAtTime(envelope[0][1],start);for(const [time,value] of envelope.slice(1))gain.gain.exponentialRampToValueAtTime(value,start+time);
 node.connect(gain).connect(voice.output);voice.sources.push(source);source.onended=()=>{source.disconnect();node.disconnect();gain.disconnect();voice.sources=voice.sources.filter(s=>s!==source);if(!voice.sources.length){voice.output.disconnect();if(pressVoices.get(id)===voice)pressVoices.delete(id)}};
 source.start(start);source.stop(end)
 }
 layer('noise',0,.12,null,['bandpass',1200,250,2.5],[[0,.01],[.04,.18],[.12,.01]]);
 layer('sine',.12,.22,[150,36],null,[[0,.65],[.22,.001]]);
 layer('noise',.12,.06,null,['lowpass',900,0,.707],[[0,.23],[.06,.001]]);
 layer('square',.12,.35,[520],['bandpass',1400,0,6],[[0,.06],[.35,.001]]);
 layer('triangle',.12,.35,[785],['bandpass',1400,0,6],[[0,.06],[.35,.001]]);
 layer('noise',.26,.26,null,['highpass',1800,0,.707],[[0,.08],[.26,.001]])
 }catch{stopPress(id)}
}
function renderActions(i){
const list=$('pickups'), items=required(i),pending=items.filter(a=>!s.actions[a.id]);list.replaceChildren();$('instructions').textContent='';$('action').textContent=pending.length?'Next · '+pending[0].title:i===7?'Choose what you told Prapor':'All required actions checked';$('kind').textContent=(items.length-pending.length)+' / '+items.length;
writeTimedText($('action'),$('action').textContent);
for(const [heading,entries] of actionGroups(i)){const section=document.createElement('section');section.className='actiongroup';if(heading){const h=document.createElement('h4');h.textContent=heading;section.append(h)}
for(const a of entries){const illustrated=Boolean(a.img||stepLocationGuides[a.id]);const label=document.createElement(illustrated?'div':'label');label.className='taskrow'+(s.actions[a.id]?' done':'')+(pending[0]===a?' next':'');const c=document.createElement('input');c.type='checkbox';c.dataset.action=a.id;c.checked=!!s.actions[a.id];c.setAttribute('aria-label',a.title);c.id='check-'+a.id;if(illustrated){label.classList.add('illustrated');const guidePage=stepLocationGuides[a.id]?.page;const picture=guidePage?document.createElement('a'):btn('',()=>inspectItem(a));if(guidePage){picture.href=guidePage;picture.target='_blank';picture.rel='noopener'}picture.className='inspect-button';picture.setAttribute('aria-label',(guidePage?'Open chamber guide: ':stepLocationGuides[a.id]?'Open map: ':'Inspect artwork: ')+a.title);const img=new Image();img.src=cardImages[a.img]||('assets/story/map-icons/'+stepLocationGuides[a.id].icon+'.webp');img.alt='';picture.append(img);label.append(picture)}const body=document.createElement(illustrated?'label':'div');if(illustrated)body.htmlFor=c.id;const title=document.createElement('strong');writeTimedText(title,a.title);body.append(title);if(a.type!=='Action'){const tag=document.createElement('small');tag.textContent=a.type;body.append(tag)}const how=document.createElement('p');how.textContent=a.id==='intel-in'&&s.previousIntel?.length&&!s.actions[a.id]?(s.previousIntel.includes('paper-in')?'Transcript already delivered. Bring Prapor the flash drive.':'Flash drive already delivered. Bring Prapor the transcript.')+' '+a.how:a.how;const done=document.createElement('p');done.className='confirm';done.id='hint-'+a.id;const info=document.createElement('span');info.className='info-mark';info.setAttribute('aria-hidden','true');info.textContent='i';done.append(info,document.createTextNode(a.done));if(a.done)c.setAttribute('aria-describedby',done.id);if(how.textContent){writeTimedText(how,how.textContent);body.append(how)}if(a.done)body.append(done);body.classList.add('step-text');const surface=document.createElement('span');surface.className='press-surface';surface.setAttribute('aria-hidden','true');surface.innerHTML='<span class="metal-strip">COMPLETE</span><span class="press-head"></span>';body.append(surface);label.append(body,c);section.append(label);
c.onchange=event=>{if(!c.checked&&view===10&&s.journey){const page=activePage();s.journey.finished=false;s.journey.page=page.id;viewedRoute=null} s.actions[a.id]=c.checked;if(a.id==='intel-in')delete s.previousIntel;if(a.id==='read-answer'&&!c.checked)s.readAnswer=0;record();const restored=document.getElementById('check-'+a.id);if(!restored)return;if(restored.checked)restored.closest('.taskrow').classList.add('press-run','shake');if(event.isTrusted)playStampSound(restored);restored.focus({preventScroll:true})}
if(a.id==='intel-in'){const reward=document.createElement('p');reward.className='note';reward.textContent=transcriptReward;section.append(reward)}
if(a.id==='hint'){section.append(outcomeLines([['Pay','$2,000 USD buys the SUV location. Search the black G-Wagon by Tunnel on Shoreline.'],['Skip','Spend $0. The drive is in the same SUV.']]))}
if(a.id==='read-answer'){section.classList.add('transcript-answer');section.append(outcomeLines([
['Yes','Receive another ₽300,000.'],
['No','You forgo the extra ₽300,000. No reputation penalty or change to your story path.']
]));const next=document.createElement('p');next.className='note';next.textContent='Either answer sends you to the plane wreck on Woods for the armored case.';section.append(next);const answers=['Answer unrecorded','Yes','No'];const menu=document.createElement('details');menu.className='transcript-menu';
const toggle=document.createElement('summary');toggle.id='transcript-toggle';toggle.textContent='Transcript reply · '+answers[s.readAnswer||0];menu.append(toggle);
const group=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent='Transcript reply';group.append(legend);
answers.forEach((answer,i)=>{const label=document.createElement('label'),radio=document.createElement('input');radio.type='radio';radio.name='transcript-reply';radio.value=i;radio.checked=i===(s.readAnswer||0);radio.onchange=()=>{s.readAnswer=i;s.actions[a.id]=i>0;record();document.getElementById('transcript-toggle')?.focus({preventScroll:true})};label.append(radio,document.createTextNode(answer));group.append(label)});
menu.onkeydown=e=>{if(e.key==='Escape'&&menu.open){menu.open=false;toggle.focus();e.preventDefault()}};
menu.append(group);section.append(menu)}}list.append(section)}
if(view===s.stage){const finish=$('finish');if(i!==7){finish.disabled=!!pending.length;finish.textContent='Continue to next objective'}else if(pending.length){finish.disabled=true;const select=$('extra').querySelector('select');if(select)select.disabled=true}}
}

migrate();
function syncTicketProgress(stage,path){
 for(const group of ticketGroups('hand_over'))for(const action of group[1])delete s.actions[action.id];
 if(stage>8)for(const group of ticketGroups(path))for(const action of group[1])s.actions[action.id]=true;
}
if(s.stage>8&&!actions(8).some(a=>Object.hasOwn(s.actions,a.id))){syncTicketProgress(s.stage,s.case);store()}
const oldIntel=['paper-in','usb-in'];
if(oldIntel.some(id=>Object.hasOwn(s.actions,id))){
  s.actions['intel-in']=oldIntel.every(id=>s.actions[id]===true);
  for(const id of oldIntel)if(s.actions[id])s.actions[id.replace('-in','-get')]=true;
  if(!s.actions['intel-in'])s.previousIntel=oldIntel.filter(id=>s.actions[id]);
  for(const id of oldIntel)delete s.actions[id];
  store();
}
const previousRepairChecks=['tool-in','battery-in','board-in'];
if(previousRepairChecks.some(id=>Object.hasOwn(s.actions,id))){
  s.actions['repairs-in'] ??= previousRepairChecks.every(id=>s.actions[id]===true);
  for(const id of previousRepairChecks){
    if(s.actions[id])s.actions[id.replace('-in','-get')] ??= true;
    delete s.actions[id];
  }
  store();
}
s.btr ??= s.fresh || s.stage===0 ? "open" : "unknown";
let view=s.stage;
function store(){try{localStorage.setItem(key,JSON.stringify(s))}catch{storageOK=false}}
function options(el,values){el.replaceChildren(...values.map((v,i)=>new Option(v,i)))}
function btn(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
function choiceMenu(id,title,entries,value,onSelect,disabled=false){
 const menu=document.createElement('details');menu.className='transcript-menu';menu.id=id+'-menu';
 const summary=document.createElement('summary');
 const fields=document.createElement('fieldset'),legend=document.createElement('legend');
 legend.textContent=title;fields.append(legend);fields.disabled=disabled;
 const update=text=>{summary.textContent=text;summary.setAttribute('aria-label',title+' · '+text)};
 for(const [key,text] of entries){
  const label=document.createElement('label'),radio=document.createElement('input');
  radio.type='radio';radio.name=id+'-choice';radio.value=key;radio.checked=String(value)===key;
  if(radio.checked)update(text);
  radio.onchange=()=>{update(text);menu.open=false;onSelect(key);(document.getElementById(menu.id)?.querySelector('summary')||summary).focus()};
  label.append(radio,document.createTextNode(text));fields.append(label);
 }
 if(disabled){summary.setAttribute('aria-disabled','true');summary.tabIndex=-1;summary.onclick=e=>e.preventDefault()}
 menu.onkeydown=e=>{if(e.key==='Escape'&&menu.open){e.preventDefault();e.stopPropagation();menu.open=false;summary.focus()}};
 menu.append(summary,fields);return menu;
}
function selectAction(values,val,callback){
 return choiceMenu('activation','Activation offer',values.map((text,i)=>[String(i),text]),val,key=>callback(Number(key)));
}
function syncChoiceSelect(el){
 const label=el.labels[0];
 const title=el.dataset.menuTitle||Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ');
 el.dataset.menuTitle=title;
 const anchor=el.parentElement===label?label:el;
 const entries=Array.from(el.options,o=>[o.value,o.text]);
 const menu=choiceMenu(el.id,title,entries,el.value,key=>{el.value=key;el.dispatchEvent(new Event('change',{bubbles:true}))},el.disabled);
 const prev=document.getElementById(menu.id);
 if(prev)prev.replaceWith(menu);else anchor.after(menu);
 el.hidden=true;
}
function syncSettingsMenus(){for(const el of $('settings').querySelectorAll('select'))syncChoiceSelect(el)}
function record(){store();render()}
function endingStatus(name) {
  const ending=endingForRun();
 if(ending&&name!==ending)return 'Closed';
 if(s.offer===1&&s.journey?.evidence==='accept'&&name==='Fallen')return 'Closed';
 if(s.journey?.finished&&ending===name)return 'Completed';
 const excludedByOffer = s.offer===2 ? name!=='Survivor' : s.offer===1 && name==='Survivor';
  if(excludedByOffer || (name==='Savior' && s.btr==='skier')) return 'Closed';
  if((s.stage===10 && !s.offer) || (name==='Savior' && s.btr==='unknown')) return 'Unconfirmed';
  return 'Available';
}
function renderOverview(){
  const tracked=groups.slice(0,7).flatMap((_,i)=>required(i));
  const complete=tracked.filter(a=>s.actions[a.id]).length+Number(Boolean(s.case));
  const total=tracked.length+1;
  const root=$('chapter-cards');root.replaceChildren();
  for(const [heading,names] of [['Main escape route',['Tour','Falling Skies','The Ticket']],['Side investigations',['Accidental Witness','Batya','Blue Fire','Boreas','The Labyrinth','The Unheard','They Are Already Here']]]){
    const label=document.createElement('h2');label.textContent=heading;
    const grid=document.createElement('div');grid.className='chapter-grid';
    for(const name of names){
      const card=document.createElement('a');card.className='chapter-card available';
      card.href=name==='Falling Skies'?'#falling-skies':name==='The Ticket'?'#the-ticket':'#'+chapterSlug(name);
      const title=document.createElement('strong');title.textContent=name;
      const status=document.createElement('span');
      const meter=document.createElement('progress');
      if(name==='Falling Skies'){meter.value=complete;meter.max=total;meter.setAttribute('aria-label','Falling Skies required objectives');status.textContent=complete+' of '+total+' required objectives complete'}
      else{
       const ticket=name==='The Ticket';
       const rows=ticket?[...actions(8),...storyRoute().flatMap(page=>page.groups.flatMap(g=>g[1]))]:sideRows(name)[0][1];
       const checked=rows.filter(a=>s.actions[a.id]).length;
       meter.max=rows.length+(ticket?1:0);meter.value=checked+(ticket&&s.offer?1:0);
       meter.setAttribute('aria-label',name+' recorded progress');
       status.textContent=ticket&&s.journey?.finished?'Completed · '+endingForRun():meter.value+' of '+meter.max+(ticket?' known route objectives':' objectives complete');
      }
      card.append(title,meter,status);grid.append(card);
    }root.append(label,grid)
  }
}
function syncPage(){
  const side=sideNames.findIndex(n=>location.hash==='#'+chapterSlug(n));
  if(side>=0)view=11+side;else if(view>=11)view=s.stage;
  const overview=!location.hash||location.hash==='#story-quest-progress';$('overview').hidden=!overview;$('detail').hidden=overview;
  if(overview){renderOverview();$('overview-title').focus()}else{
    if(location.hash==='#falling-skies'&&view>=8)view=s.stage<8?s.stage:7;
    if(location.hash==='#the-ticket'&&view<8)view=s.stage>=8?s.stage:8;
    render();$('active-chapter').focus({preventScroll:true})
  }
  window.scrollTo(0,0)
}
addEventListener('hashchange',syncPage);
function addNavigationGroup(title){
 const group=document.createElement('div'),label=document.createElement('span'),buttons=document.createElement('div');
 group.className='offer-nav-group';group.setAttribute('role','group');group.setAttribute('aria-label',title);
 label.className='offer-nav-label';label.textContent=title;buttons.className='offer-nav-buttons';
 group.append(label,buttons);$('steps').append(group);return buttons;
}
function render(){
const side=view>=11?sideNames[view-11]:null;
$('active-chapter').textContent=side||(view<8?'Falling Skies':'The Ticket');
const hash=side?'#'+chapterSlug(side):view<8?'#falling-skies':'#the-ticket';
if(location.hash!==hash)history.replaceState(null,'',hash);

const current=view===s.stage, after=view===10;
const end= s.offer===2?["Seek Prapor’s way out","Survivor route · Shoreline","Test the card at Terminal","Try the scanner below the Shoreline Terminal intercom. After it rejects the card, extract and ask Prapor for help."]:["Find the master keycard","Kerman route · The Lab","Search Kruglov’s office","Bring a black Labs keycard with at least two uses to office R22. Open the safe and extract with the master keycard. Kerman’s later evidence decisions separate the remaining routes."];
const st=side?[side,'Story chapter','Follow your journal','']:after&&!s.offer?['Identify your activation answer','The Ticket · Saved decision missing','Check your story journal','A master keycard objective follows acceptance. A rejected unactivated card and a request for Prapor’s help follow refusal. Use Set my progress to record the matching choice.']:after?end:stages[view];$('chapter').textContent=current?'Current objective':'Browsing objective';$('title').textContent=st[0];$('place').textContent=st[1];$('action').textContent=st[2];$('instructions').textContent=st[3];writeTimedText($('instructions'),st[3]);$('kind').textContent=[7,9].includes(view)?'Decision':'Required';$('pickups').replaceChildren();$('extra').replaceChildren();
for(const [id,name,loc] of (view<8?[]:st[4]||[])){const row=document.createElement('label');row.className='pick';const im=new Image();im.src=images[id];im.alt=name;const desc=document.createElement('div');desc.innerHTML='<b></b><span></span>';desc.firstChild.textContent=name;desc.lastChild.textContent=loc;const c=document.createElement('input');c.type='checkbox';c.setAttribute('aria-label','Collected '+name);c.checked=!!s.picks[id];c.onchange=()=>{s.picks[id]=c.checked;store()};const checkLabel=document.createElement('span');checkLabel.className='check-label';checkLabel.textContent=view===4?'Handed in':'Collected';c.setAttribute('aria-label',checkLabel.textContent+' '+name);row.append(im,desc,checkLabel,c);$('pickups').append(row)}
function note(t){const p=document.createElement('p');p.className='note';p.textContent=t;$('extra').append(p)}

if(view===9)$('extra').append(outcomeLines([['Accept',activationEffects[1]],['Refuse',activationEffects[2]]]));

if(view>=8&&st[5])note(st[5]);if(view===8&&!s.case)note('Use Set Progress to record who kept the case and see your next assignment.');
let choice=0;const finish=$('finish');finish.disabled=false;finish.textContent=current?'Mark step complete':'Return to current step';
const tabs=$('case-tabs');
tabs.replaceChildren();
tabs.hidden=view!==7;
if(view===7){
 const labels=caseOptions.map(item=>item.title);
 const panel=document.createElement('section');
 panel.id='case-impact';panel.className='case-impact';panel.setAttribute('role','tabpanel');panel.tabIndex=0;
 $('extra').append(panel);
 $('instructions').textContent='Compare the two paths. All four endings remain possible at this decision.';
 function showCase(index){
  choice=caseOptions[index].id;
  const kept=choice==='keep_case';
  Array.from(tabs.children).forEach((tab,i)=>{
   tab.setAttribute('aria-selected',String(index===i));tab.tabIndex=index===i?0:-1;
  });
  panel.setAttribute('aria-labelledby','case-tab-'+index);
  panel.replaceChildren();
  function line(tag,copy){const el=document.createElement(tag);el.textContent=copy;panel.append(el)}
  line('small',caseOptions[index].reward);
  line('p',kept?'Hold onto the case and take it to Mechanic instead.':'Give Prapor the case. Denying him first still counts as this path.');
  line('h4',kept?'Upfront work · Skipping Lightkeeper':'Upfront work · Lighthouse detour');
  line('p',kept?'Bypasses the Lighthouse/Lightkeeper recovery grind right now, at the cost of Prapor rep.':"Chase Prapor's missing setup on Lighthouse (which can require unlocking Lightkeeper first), bring Blue Folders, and finish an Interchange raid objective.");
  line('h4','Later forks');
  const deal=document.createElement('p');
  const hunt=document.createElement('p');
  if(kept){
   deal.innerHTML="<strong>Decline Kerman's deal:</strong> Much harsher—<strong>₽500M</strong> plus a 72-hour push (TerraGroup folders, 50 Streets kills, 4 PMC kills in one raid and extract), or handing over a Kappa container if time runs out.";
   hunt.innerHTML='<strong>Refuse the evidence hunt:</strong> Still requires heavy gear (50 military/advanced electronics, 40 repair kits, and a Theta/Epsilon/Kappa container) alongside Reserve cargo and <strong>US$1M</strong>.';
  }else{
   deal.innerHTML="<strong>Decline Kerman's deal</strong> (pay Prapor to settle instead of activating): Costs <strong>₽300M</strong>—saving <strong>₽200M</strong> and skipping a 72-hour folder/combat stretch (plus the Kappa deadline risk).";
   hunt.innerHTML='<strong>Refuse the evidence hunt</strong> (skip a big item turn-in): Drops the 50 electronics, 40 repair kits, and container ask, though you still pull Reserve cargo and pay <strong>US$1M</strong>.';
  }
  panel.append(deal,hunt);
  if(current){finish.disabled=false;finish.textContent='Record choice: '+labels[index]}
 }
 labels.forEach((label,i)=>{
  const tab=btn(label,()=>showCase(i));tab.type='button';tab.id='case-tab-'+i;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
  tab.onkeydown=e=>{
   const target={ArrowRight:(i+1)%labels.length,ArrowLeft:(i+labels.length-1)%labels.length,Home:0,End:labels.length-1}[e.key];
   if(target===undefined)return;e.preventDefault();showCase(target);tabs.children[target].focus();
  };
  tabs.append(tab);
 });
 showCase(Math.max(0,caseOptions.findIndex(item=>item.id===s.case)));
}
if(view===9&&current){const out=document.createElement('p');out.className='outcome';out.textContent='Select an answer to see its consequence.';finish.disabled=true;finish.textContent='Save this decision';$('extra').append(selectAction(offers,0,v=>{choice=v;finish.disabled=!v;out.replaceChildren(endingNames(activationEffects[v]||'Select an answer to see its consequence.'))}),out)}
if(after&&current){finish.textContent='Set Progress';finish.onclick=edit}else finish.onclick=()=>{if(current){if(view===7)s.case=choice;if(view===9)s.offer=choice;for(const [id] of st[4]||[])s.picks[id]=true;s.stage++;}view=s.stage;record()};
if(view<7){$('title').textContent=headings[view];renderActions(view)}
if(view===8){renderActions(8);if(current&&!s.case)finish.disabled=true}
if(side){
 renderActions(view);finish.textContent='All Chapters';finish.onclick=()=>{location.hash='story-quest-progress'};
}
if(after&&current&&s.case&&s.offer)renderEndingPage();
if(after&&(!s.offer||!s.case)){ $('action').textContent='Record your earlier decision';$('instructions').textContent='Use Set Progress to record who kept the case and your activation answer.'; }
$('notice').textContent=storageOK?'Progress saved in this browser':'Progress available for this session';
$('decision').textContent=s.offer===1&&s.journey?.more?(s.journey.more==='stop'?'Stopped after two evidence handovers.':'Committed to finishing the evidence hunt.'):s.offer===1&&s.journey?.evidence?(s.journey.evidence==='accept'?'Accepted Kerman’s evidence hunt.':'Refused Kerman’s evidence hunt.'):s.offer?offers[s.offer]+' · Mr. Kerman':s.case?cases[s.case]:s.btr==='skier'?'Completed Choose Your Friends Wisely for Skier.':s.btr==='driver'?'Completed The Price of Independence for the BTR Driver.':'No route decision recorded yet.';
$('paths').replaceChildren(...['Survivor','Fallen','Debtor','Savior'].map((name,i)=>{const d=document.createElement('div');const status=endingStatus(name);d.className='path '+(status==='Closed'?'lock':status==='Available'?'open':'');d.append(endingNames(name));const l=document.createElement('span');l.textContent=status;d.append(l);return d}));
const reason=s.offer===2?'Follow Prapor’s route to Terminal. Only Survivor remains.':s.offer===1?'Follow Kerman’s master keycard route. Survivor is no longer possible.':s.stage===10?'Record your past activation answer to identify your route.':s.case==='keep_case'?'Go to Mechanic with the case. Skipping Lightkeeper’s recovery assignment leaves ending eligibility unchanged.':s.case?'Recover the case through Lightkeeper in The Ticket. Handing it over leaves ending eligibility unchanged.':s.stage>=8?'Case ownership is unknown. Record the handover or retention to identify your next assignment.':'The first Falling Skies route choice is who keeps the armored case.';
$('explain').textContent=(s.journey?.finished?'Completed '+endingForRun()+' at Terminal.':s.journey?.evidence?(endingForRun()?'Recorded route: '+endingForRun()+'.':'Continue with the evidence hunt. The next decision follows two handovers.') :reason)+(s.offer!==2&&s.btr==='unknown'?' Savior also depends on your BTR quest history. Record it in Set my progress.':s.offer!==2&&s.btr==='skier'?' Completing Choose Your Friends Wisely rules out Savior.':'');
$('steps').replaceChildren(...[0,1,2,3,4,5,6,7,8,9].map((n)=>{const b=btn((n<s.stage?'✓ ':'')+(n===8?'The Ticket':n===9?'Activation offer':['Crash site','G-Wagon','Recorder','Repair supplies','Chairman’s house','Prapor’s question','Armored case','First branch · Armored case'][n]),()=>{view=n;viewedRoute=null;render()});if(n===view)b.setAttribute('aria-current','step');return b}));
 if(side){$('steps').replaceChildren(...sideNames.map((name,i)=>{const complete=sideRows(name)[0][1].every(a=>s.actions[a.id]);const b=btn((complete?'✓ ':'')+name,()=>{location.hash=chapterSlug(name)});if(name===side)b.setAttribute('aria-current','step');return b}))}
 if(!side){
  const earlyButtons=Array.from($('steps').children);
  addNavigationGroup('Before the offer').append(...earlyButtons);
 }
 if(!side&&s.stage===10&&s.case&&s.offer){
  const laterButtons=addNavigationGroup('After the offer');
  const pages=storyRoute(),idx=pages.findIndex(p=>p.id===activePage().id),limit=Math.max(0,pages.findIndex(p=>p.id===s.journey?.page));
  for(let i=0;i<=limit;i++){const p=pages[i],complete=i<limit||s.journey?.finished,b=btn((complete?'✓ ':'')+p.title,()=>{view=10;viewedRoute=p.id;render()});if(after&&i===idx)b.setAttribute('aria-current','step');laterButtons.append(b)}
 }
}
function rewardFigure(reward, scene=false){
 const figure=document.createElement('figure');
 if(scene)figure.className='survivor-scene';
 if(reward.src){
  const image=new Image();
  image.loading='lazy';image.alt='';image.src=reward.src;figure.append(image);
 }
 const caption=document.createElement('figcaption');caption.textContent=reward.name;
 const detail=reward.detail||(scene?'Main menu background':'');
 if(detail){const description=document.createElement('small');description.textContent=detail;caption.append(description)}
 figure.append(caption);return figure;
}
function showEndingRewards(){
 const ending=endingForRun(),rewards=storyEndingRewards[ending];
 if(!rewards)return;
 const dialog=$('ending-rewards');
 $('ending-rewards-label').textContent='The Ticket · '+ending+' ending';
 $('ending-rewards-summary').textContent='You reached the evacuation boat and completed the '+ending+' ending.';
 $('ending-scene').replaceChildren(rewardFigure(rewards.scene,true));
 $('ending-items').replaceChildren(...rewards.items.map(item=>rewardFigure(item)));
 $('ending-finishes-title').textContent=ending+' hideout finishes';
 for(const [id,items] of [['ending-finishes',rewards.finishes],['ending-extras',rewards.extras]]){
  $(id+'-section').hidden=!items?.length;
  $(id).replaceChildren(...(items||[]).map(item=>rewardFigure(item)));
 }
 $('ending-xp').textContent=rewards.xp?'+'+rewards.xp+' EXP':'';
 const sources=$('ending-sources');sources.replaceChildren('Game artwork by Battlestate Games.');
 rewards.sources.forEach(({name,url},i)=>sources.append(i?' · ':' ',credit(url,name)));
 dialog.querySelector('details').open=false;
 window.frameElement?.classList.add('inspection-open');
 dialog.onclose=()=>window.frameElement?.classList.remove('inspection-open');
 $('ending-chapters').onclick=()=>{dialog.close();location.hash='story-quest-progress'};
 dialog.showModal();dialog.scrollTop=0;
}
function renderEndingPage(){
 const j=s.journey??={},pages=storyRoute(),page=activePage();
 const currentIndex=Math.max(0,pages.findIndex(p=>p.id===j.page)),index=pages.findIndex(p=>p.id===page.id),current=index===currentIndex;
 const finish=$('finish');
 $('chapter').textContent=current?'Current objective':'Browsing objective';
 $('title').textContent=page.title;$('place').textContent=page.place;
 function next(){const path=storyRoute(),following=path[path.findIndex(p=>p.id===page.id)+1];if(following)j.page=following.id;else j.finished=true;viewedRoute=null;record();if(!following)showEndingRewards()}
 if(page.decision){
  const d=page.decision,choices=d.choices;
  $('action').textContent='Record your in-game choice';$('kind').textContent='Decision';
  $('instructions').textContent='Review the ending consequences before recording your answer.';
  $('extra').append(outcomeLines(choices.map(row=>[row[1],row[2]])));
  if(!current){finish.disabled=false;finish.textContent='Return to current step';finish.onclick=()=>{viewedRoute=null;render()};return}
  let pick=j[d.key]||'';
  $('extra').append(choiceMenu('evidence-decision',page.title,[['','Choose your answer'],...choices.map(row=>row.slice(0,2))],pick,value=>{pick=value;finish.disabled=!value}));
  finish.disabled=!pick;finish.textContent='Save this decision';finish.onclick=()=>{if(pick){j[d.key]=pick;next()}};return;
 }
 renderActions(10);
 if(required(10).some(a=>!s.actions[a.id]))$('action').textContent='Objective checklist';
 if(page.id==='pay' && s.case==='keep_case'){
  const heading=document.createElement('span');
  heading.className='payment-warning-title';heading.textContent='BEFORE YOU PAY';
  $('action').replaceChildren(heading);
  const warning=document.createElement('span');
  warning.className='payment-warning-copy';
  warning.textContent='Once you pay Prapor in-game, you have 72 IRL hours to complete his next four objectives. If time runs out, you must hand over a Kappa container to continue the story.';
  $('instructions').replaceChildren(warning);
 }
 if(page.id==='deadline' && j.deadline!=='expired'){
  $('action').textContent='Quest Completion Deadline - 72 Hours IRL';
 }
 if(page.id==='deadline'&&current){
  const expired=j.deadline==='expired';
  const control=choiceMenu('timer-status','In-game deadline',[['active','Within the 72-hour deadline'],['expired','Deadline missed · hand over Kappa']],expired?'expired':'active',value=>{j.deadline=value;record()});
  $('extra').append(control);
 }
 if(!current){finish.disabled=false;finish.textContent='Return to current step';finish.onclick=()=>{viewedRoute=null;render()};return}
 if(j.finished&&required(10).some(a=>!s.actions[a.id])){j.finished=false;store()}
 if(j.finished){
  const rewards=document.createElement('button');rewards.textContent='View '+endingForRun()+' rewards';rewards.onclick=showEndingRewards;$('extra').append(rewards);
 }
 if(j.finished){$('action').textContent=endingForRun()+' complete';finish.textContent='All Chapters';finish.disabled=false;finish.onclick=()=>{location.hash='story-quest-progress'};return}
 finish.disabled=required(10).some(a=>!s.actions[a.id]);finish.textContent=index===pages.length-1?'Finish '+endingForRun():'Continue to next objective';finish.onclick=next;
 if(endingForRun()==='Savior'&&s.btr==='skier'){finish.disabled=true;$('instructions').textContent='Your saved Skier choice blocks the required BTR standing. Check Set Progress against your in-game history.'}
}
function edit(){$('btr').value=s.btr;$('startmode').value='resume';for(const id of ['position','history','offer','btr'])$(id).disabled=false;options($('position'),[...stages.map((st,i)=>(i<8?'Falling Skies · ':'The Ticket · ')+st[0]),'The Ticket · After the activation offer']);$('position').value=s.stage;$('history').value=s.case;$('offer').value=s.offer;$('conflict').hidden=true;syncSettingsMenus();$('settings').showModal()}
$('history').replaceChildren(new Option('Unknown or undecided','0'),...caseOptions.map(item=>new Option(cases[item.id],item.id)));options($('offer'),offers);options($('whatif'),['Hand the case to Prapor','Keep the armored case','Accept Kerman’s activation offer','Refuse Kerman’s activation offer']);function forecast(){const routes=['Recover the case through Lightkeeper. Ending eligibility stays the same.','Skip recovery and take the case to Mechanic. Ending eligibility stays the same.','Seek the master keycard in The Lab. This excludes Survivor.','Seek Prapor’s help at Terminal. Only Survivor remains.'];$('forecast').textContent=routes[+$('whatif').value]}forecast();$('whatif').onchange=forecast;syncChoiceSelect($('whatif'));$('edit').onclick=edit;$('resume').onclick=()=>{view=s.stage;viewedRoute=null;render()};
$('startmode').onchange=()=>{const fresh=$('startmode').value==='fresh';for(const id of ['position','history','offer','btr'])$(id).disabled=fresh;$('btr').value=fresh?'open':s.btr;$('position').value=fresh?0:s.stage;$('history').value=fresh?0:s.case;$('offer').value=fresh?0:s.offer;$('conflict').hidden=!fresh;$('conflict').textContent='Saving a fresh start replaces this browser’s saved run.';syncSettingsMenus()};
$('save').onclick=()=>{if($('startmode').value==='fresh'){s={stage:0,case:0,offer:0,picks:{},actions:{},fresh:true,btr:'open'};view=0;$('settings').close();record();return}
const stage=+$('position').value,c=normalizeCase($('history').value),o=+$('offer').value;if((stage<=7&&c)||(stage<10&&o)){const msg=$('conflict');msg.hidden=false;msg.textContent=stage<=7&&c?'Choose a Ticket objective if you already settled the case decision.':stage<10?'Select “After the activation offer” to record Kerman’s answer.':'Select the answer you gave Kerman, or choose an earlier objective.';return}if(stage< s.stage){for(const st of stages.slice(stage))for(const [id] of st[4]||[])delete s.picks[id]}if(stage!==s.stage){s.fresh=false;for(let i=0;i<Math.min(8,stage);i++)for(const a of required(i))s.actions[a.id]=true;if(stage<s.stage)for(let i=stage;i<8;i++)for(const a of actions(i))delete s.actions[a.id]}if(stage<=4&&stage<s.stage)delete s.previousIntel;if(stage<=5&&stage<s.stage)s.readAnswer=0;if(stage!==s.stage||c!==s.case)syncTicketProgress(stage,c);
if(stage!==10||o!==s.offer||c!==s.case){
 delete s.journey;viewedRoute=null;
 for(const id of Object.keys(s.actions))if(id.startsWith('route-'))delete s.actions[id];
}
s.stage=stage;s.case=c;s.offer=o;s.btr=$('btr').value;view=stage;$('settings').close();record()};syncPage();
function selectInspectionView(mapVisible){
 stopInspectionDrag();
 window.frameElement?.classList.add('inspection-open');
 $('inspection-map').hidden=!mapVisible;
 $('inspection-reference').hidden=mapVisible;
 $('map-view').setAttribute('aria-pressed',mapVisible);
 $('reference-view').setAttribute('aria-pressed',!mapVisible);
}
let inspectionZoom=1;
function zoomInspection(value,x,y){
 const viewport=$('map-window'),surface=$('map-surface');
 x??=viewport.clientWidth/2;y??=viewport.clientHeight/2;
 const inset=Math.max(0,(viewport.clientWidth-surface.offsetWidth)/2);
 const px=(viewport.scrollLeft+x-inset)/Math.max(1,surface.offsetWidth),py=(viewport.scrollTop+y)/Math.max(1,surface.offsetHeight);
 inspectionZoom=Math.max(1,Math.min(6,value));
 surface.style.width=(inspectionZoom*mapBasePercent)+'%';
 viewport.scrollTo(px*surface.offsetWidth+Math.max(0,(viewport.clientWidth-surface.offsetWidth)/2)-x,py*surface.offsetHeight-y);
 $('map-scale').textContent=Math.round(inspectionZoom*100)+'%';
 $('map-out').disabled=inspectionZoom===1;$('map-in').disabled=inspectionZoom===6;
 $('map-target').textContent=inspectionZoom===1?(currentPin?'Zoom to '+currentPin[3].split(' · ')[0]:'Zoom in on map'):'Show full map';
}
$('map-view').onclick=()=>selectInspectionView(true);
$('reference-view').onclick=()=>selectInspectionView(false);
$('map-in').onclick=()=>zoomInspection(inspectionZoom*1.4);
$('map-out').onclick=()=>zoomInspection(inspectionZoom/1.4);
$('map-target').onclick=()=>{
 const viewport=$('map-window'),surface=$('map-surface');
 if(inspectionZoom>1){zoomInspection(1);viewport.scrollTo(0,0);return}
 zoomInspection(2.8);
 viewport.scrollTo(surface.offsetWidth*(currentPin?.[0]??0.5)-viewport.clientWidth/2,surface.offsetHeight*(currentPin?.[1]??0.5)-viewport.clientHeight/2);
};
$('map-window').addEventListener('wheel',event=>{
 if(event.ctrlKey)return;
 event.preventDefault();const rect=event.currentTarget.getBoundingClientRect();
 zoomInspection(inspectionZoom*Math.exp(-Math.max(-160,Math.min(160,event.deltaY))*.0025),event.clientX-rect.left,event.clientY-rect.top);
},{passive:false});
let inspectionDrag=null;
function stopInspectionDrag(){
 if(!inspectionDrag)return;
 const {id}=inspectionDrag;inspectionDrag=null;
 const surface=$('map-surface');
 if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
}
const mapSurface=$('map-surface');
mapSurface.onpointerdown=event=>{
 if(event.pointerType!=='mouse'||event.button!==0||event.buttons!==1)return;
 const viewport=$('map-window');
 mapSurface.setPointerCapture(event.pointerId);event.preventDefault();
 inspectionDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
};
mapSurface.onpointermove=event=>{
 if(!inspectionDrag||inspectionDrag.id!==event.pointerId)return;
 if(!(event.buttons&1)){stopInspectionDrag();return}
 $('map-window').scrollTo(inspectionDrag.left+inspectionDrag.x-event.clientX,inspectionDrag.top+inspectionDrag.y-event.clientY);
};
mapSurface.onpointerup=mapSurface.onpointercancel=mapSurface.onlostpointercapture=stopInspectionDrag;
window.addEventListener('blur',stopInspectionDrag);
function restoreInspectionFrame(){
 stopInspectionDrag();
 window.frameElement?.classList.remove('inspection-open');
}
$('inspection').addEventListener('close',restoreInspectionFrame);
window.addEventListener('pagehide',restoreInspectionFrame);
$('inspection').addEventListener('mousedown',event=>{
 if(event.button===1 && !event.target.closest('a'))event.preventDefault();
});
