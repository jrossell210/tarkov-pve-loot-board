// Checklist stages after Kerman's activation offer. Stable IDs retain individual checks.
function routeRow(id,title,how='',done='',type='Action'){return A('route-'+id,title,how,done,'',type)}
function routePage(id,title,place,rows,decision,groupTitle=''){
 return {id,title,place,groups:[[groupTitle,rows.map(row=>routeRow(id+'-'+row[0],...row.slice(1)))]],decision};
}
function endingForRun(){
 if(s.offer===2)return 'Survivor';
 if(s.offer!==1)return '';
 if(s.journey?.evidence==='refuse')return 'Fallen';
 if(s.journey?.evidence==='accept')return ({stop:'Debtor',continue:'Savior'})[s.journey?.more]||'';
 return '';
}
function storyRoute(){
 const state=s.journey||{},pages=[];
 const page=(...args)=>pages.push(routePage(...args));
 if(!s.case||!s.offer)return pages;
 const kept=s.case==='keep_case',ending=endingForRun();
 if(s.offer===2){
  page('test','Test the card at Terminal','Survivor · Shoreline',[
   ['scan','Scan Kruglov’s RFID keycard','Use the reader beneath the port intercom. The card will be rejected.'],
   ['extract','Extract from Shoreline'],
   ['talk','Ask Prapor for passage','Tell him the reader rejected your card. He offers a way into Terminal.']
  ],undefined,'Shoreline and trader objectives');
  page('pay','Pay Prapor for passage','Survivor · Prapor',[
   ['payment-'+s.case,kept?'Hand over ₽500,000,000':'Hand over ₽300,000,000',kept?'Paying starts the shared deadline for all three assignments.':'Your earlier handover skips Prapor’s timed assignments.','',kept?'Deadline: 72 IRL hours':'Action']
  ],undefined,kept?'Payment':'');
  if(kept){
   page('deadline','Complete Prapor’s timed assignments','Survivor · 72-hour deadline',state.deadline==='expired'?[
    ['kappa','Hand over a Kappa secure container','This is Prapor’s fallback after the in-game deadline expires.']
   ]:[
    ['folders','Collect four TerraGroup report folders','Search The Lab for the Finance, Personnel, Developments and Reports folders.'],
    ['data','Copy the reports at the Intelligence Center','Use the unlocked recipe, then deliver the data to Prapor.','','Craft time: 6 hours'],
    ['streets','Eliminate 50 targets on Streets of Tarkov','Follow the target counter in your journal.'],
    ['pmcs','Eliminate four PMCs in one raid and survive','Extract alive after your fourth PMC kill.','Transits count. For example, get three PMC kills, transit to another map for the fourth, then extract alive.']
   ],undefined,state.deadline==='expired'?'Missed deadline':'All three assignments share the same 72-hour window.');
  }
  page('letter','Collect Prapor’s letter','Survivor · Prapor',[
   ['letter','Speak to Prapor on his trader screen','Continue the conversation to receive the letter for the port checkpoint on Shoreline.']
  ]);
 }else{
  page('master','Find the laboratory master keycard','Kerman · The Lab',[
   ['black','Bring a black Labs keycard with two uses','You need both swipes for the office and safe.'],
   ['master','Retrieve the master keycard','Open the safe in Kruglov’s office R22 and extract with the card.']
  ]);
  page('encrypt','Activate Kruglov’s keycard','Kerman · Mechanic',[
   ['lead','Ask Mechanic about the RFID encryption device','After extracting with the master keycard, open Mechanic’s trader dialogue. Select the conversation about the encryption device when it appears.','If Mechanic has no dialogue yet, return to The Lab and extract alive. It may take 30 minutes or more across multiple raids. Once the device objective shows Failed, check with Mechanic again.','Raid time: ~30 minutes total'],
   ['coins','Deliver 40 physical bitcoins to Mechanic','After asking Mechanic about the device, wait for his payment request. Hand over the bitcoins and collect Elektronik’s key.','Some walkthroughs report a longer wait of 24–30 hours.','Time gate: ~6–12 IRL hours'],
   ['device','Retrieve the RFID encryption device','Open Elektronik’s apartment at Klimova 14A on Streets. Look under the coffee table and extract.','Bring Elektronik’s apartment key.'],
   ['craft','Craft the activated RFID keycard','At Intelligence Center level 1 use Kruglov’s card, a blank card, the master keycard and the encryption device. Keep the hideout powered.','','Craft time: 23 hours, 30 minutes'],
   ['scan','Test the activated card at the port','Use the Shoreline Terminal reader. Return to Kerman for his evidence request.']
  ]);
  page('evidence','Answer the evidence request','Kerman · Route decision',[],{key:'evidence',choices:[
   ['accept','Agree to find evidence','Fallen closes. Debtor and Savior depend on your next evidence decision and earlier prerequisites.'],
   ['refuse','Refuse the evidence hunt','Only Fallen remains. Prapor can arrange passage with the smugglers.']
  ]});
  if(!state.evidence)return pages;
  if(state.evidence==='accept'){
   page('first-two','Deliver two pieces of major evidence','Kerman · Intelligence Center',[
    ['one','Deliver the first piece of major evidence','Use the Intelligence Center laptop. The side investigations on All Chapters identify evidence to collect. Another piece is the transcript behind the painting in Cardinal apartment 2 on Streets; bring the apartment key and a black Labs card.'],
    ['two','Deliver the second piece of major evidence','Kerman now asks whether you will continue.']
   ]);
   page('more','Answer Kerman after two pieces','Kerman · Route decision',[],{key:'more',choices:[
    ['continue','Continue gathering evidence',s.btr==='skier'?'Warning: siding with Skier has already blocked the required BTR standing for Savior. Continuing also closes Debtor.':'Commit to Savior. Debtor closes. Savior still requires the BTR Driver’s side of The Price of Independence.'],
    ['stop','Refuse to gather more','Commit to Debtor. Savior closes. Find another way out through Lightkeeper.']
   ]});
   if(!state.more)return pages;
  }
  if(ending==='Fallen'){
   page('smugglers','Arrange passage with Prapor','Fallen · Trader contacts',[
    ['traders','Ask the traders about leaving Tarkov','Speak to Prapor about his smugglers.'],
    ...(kept?[['electronics','Hand over 50 military or advanced electronics'],['kits','Hand over 40 repair kits','Use armor or weapon repair kits accepted by the in-game hand-in.'],['container','Hand over a secure container','Prapor accepts Theta, Epsilon or Kappa.']]:[]),
    ['cargo','Retrieve the case with dangerous cargo','Open the command bunker storage room on Reserve with the RB-PKPTS key. Extract and give the case to Prapor.'],
    ['money','Pay Prapor US$1,000,000'],
    ['hash','Collect Prapor’s hash codes','After delivering the cargo and payment, wait for Prapor’s message and collect his flash drive.','Some walkthroughs report a longer wait of about 48 hours.','Time gate: ~18–24 IRL hours'],
    ['power','Build Solar Power level 1','If you already have Solar Power, check off this step.','','Build time: 72 hours'],
    ['card','Craft the reprogrammed RFID keycard','Use the Intelligence Center recipe with Prapor’s hash codes.','','Craft time: 5 hours, 30 minutes']
   ]);
  }
  if(ending==='Debtor'){
   page('contact-lk','Find another way out','Debtor · Lightkeeper',[
    ['traders','Ask the traders about escaping','Speak with Lightkeeper after the other traders. Unlock access first if necessary.'],
    ...['Lighthouse','Woods','Customs','Ground Zero','Factory'].map((map,i)=>['survey-'+i,'Retrieve the topographic survey on '+map,'Extract with the survey item for Lightkeeper.']),
    ['drive','Deliver the compiled topographic data','At Intelligence Center level 1, combine the five surveys with a military flash drive. Deliver the finished drive to Lightkeeper.','','Craft time: 6 hours']
   ]);
   page('lk-card','Earn Lightkeeper’s keycard','Debtor · Lightkeeper',[
    ['woods','Eliminate 30 PMCs on Woods'],['tags','Deliver 100 PMC dogtags'],
    ['amulets','Collect six Sacred Amulets','Search Dorm 314 on Customs, the two marked rooms on Streets and the three marked rooms on Reserve.'],
    ['stash','Stash the amulets on Lighthouse','Use the island stash room marked by your journal.'],
    ['card','Collect the RFID keycard with unknown name','Return to Lightkeeper. Bring this card to Shoreline.']
   ]);
  }
  if(ending==='Savior'){
   page('proof','Finish the evidence handovers','Savior · Kerman',[
    ['intel','Build Intelligence Center level 3','If your Intelligence Center is already level 3, check off this step.','','Build time: 24 hours'],
    ['eight','Reach eight of nine major evidence handovers','The first two count. Collect the remaining pieces through the side investigations or the Cardinal apartment transcript on Streets.'],
    ['negotiate','Negotiate with Kerman','Agree to continue when he says the evidence is insufficient.'],
    ['alpha','Receive the Alpha-1 container','Keep the container holding TerraGroup evidence for Terminal.'],
    ['contact','Wait for Kerman’s trusted contact','When Fence sends you a message, open his trader dialogue.','Some walkthroughs report a longer wait of about 48 hours.','Time gate: ~12–24 IRL hours']
   ]);
   page('fence','Complete Fence’s PvE assignments','Savior · Fence and BTR Driver',[
    ['standing','Reach and maintain 4.0 Fence reputation'],
    ['interchange','Eliminate five PMCs on Interchange in one raid','Avoid killing Scavs during the assignment.'],
    ['shoreline','Eliminate five PMCs on Shoreline in one raid','Avoid killing Scavs during the assignment.'],
    ['driver','Reach 0.4 BTR Driver standing','Complete The Price of Independence for the Driver. Siding with Skier in Choose Your Friends Wisely blocks this requirement.'],
    ['hash','Collect the flash drive with Kerman’s hash codes','Claim the flash drive from your in-game mail, then report back to Fence.'],
    ['power','Build Solar Power level 1','If you already have Solar Power, check off this step.','','Build time: 72 hours'],
    ['card','Craft the reprogrammed RFID keycard','Use the Intelligence Center recipe with Kerman’s hash codes. Pack Alpha-1 in your quest inventory.','','Craft time: 5 hours, 30 minutes']
   ]);
  }
 }
 if(ending){
  page('terminal-'+ending,'Reach the Terminal evacuation boat',ending+' · Shoreline → Terminal',[
   ['access',ending==='Survivor'?'Use Prapor’s letter at Checkpoint 11':'Use your route’s RFID card at the Terminal intercom','Go to the Shoreline port at night. '+(ending==='Survivor'?'Use the call button.':'Use the reader.')+' Follow the guards’ directions with your weapon lowered.'+(ending==='Savior'?' Bring Alpha-1 with the evidence.':''),ending==='Survivor'?'This takes you from Shoreline into the Terminal map. You’ll recover your gear at the armory inside Terminal.':'','Plan entry: 22:00–04:00 in game'],
   ['armory','Recover your gear from the armory','Find one armory key. Open the in-raid photos for the four possible locations, starting just outside your spawn building. Use the key to unlock the gear room and collect your equipment from the lockers.'+(ending==='Savior'?' Retrieve Alpha-1 from the desk under the window.':'')],
   ['pass','Make your way to the Seaport Terminal','Search the weapon box inside the building to find the Black Division keycard.','100% guaranteed spawn inside the weapon box on top of the tipped-over ATM.'],
   ['depot','Open the fuel depot gate','Find the Terminal SZ-1 charge in the depot area. Place it at the marked gate and proceed to the pumping station.'],
   ['pumps','Restore power to the pumping station','Repair the damaged panel, using a Toolset if you have one. Then press the drain button inside the pumping station near its entrance.'],
   ['key','Retrieve the pier key','Search the unlocked safe in the drained pumping station.'],
   ['pier','Unlock the pier checkpoint','Follow the tracks toward the containers and use the key at the pier gate. Opening the gate starts the evacuation timer.','','Evacuation deadline: 3 minutes'],
   ['boat','Extract on the evacuation boat','Board the Zubr before the on-screen timer expires. Mark this only after a successful extraction.']
  ]);
 }
 return pages;
}
