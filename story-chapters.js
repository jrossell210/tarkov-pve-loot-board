// Independent journal checklists. Viewing a chapter never changes the saved ending route.
const sideChapters={
 'Tour':[
  ['Finish the opening Ground Zero raid','Extract and talk to Therapist.'],
  ['Unlock Streets of Tarkov','Pay Therapist for access.'],
  ['Visit Interchange for Ragman','Return to him after the visit objective registers.'],
  ['Open Customs with Skier','Complete the Customs visit and hand over five found-in-raid building materials.'],
  ['Open Factory with Mechanic','Visit Factory and hand over two found-in-raid weapons.'],
  ['Complete the Woods objectives','Eliminate three targets and satisfy the visit requirement in your journal.'],
  ['Try the Terminal intercom','On Shoreline, follow the port road to the intercom. Leave when the guards turn you away.'],
  ['Unlock Reserve','Bring Prapor five PMC dogtags.'],
  ['Unlock Lighthouse','Pay Mechanic the dollar amount in your journal.'],
  ["Visit The Lab","Once the transit opens, enter with a Labs access keycard. Inspect the management office, server room and sewage exit.","Transit opens: 1 minute into the raid"]
 ],
 'Accidental Witness':[
  ['Investigate Customs dorm room 110','Read the note outside and retrieve Kozlov’s letter inside.'],
  ['Follow Skier’s apartment lead','Search Zmeisky 3, apartment 7, on Streets. Read the documents and report to Skier.'],
  ['Ask Ragman about Anastasia','Search the mailbox at Chekannaya 13 for the letter and newspaper.'],
  ['Find the courier’s envelope','Look near the bicycle behind the two-storey dorms on Customs. Return to Skier.'],
  ['Search Reshala’s bunkhouse','Unlock the Customs bunkhouse and inspect the notes inside.'],
  ['Listen to the incriminating tape','Look for it in the Shoreline village house with the damaged door.']
 ],
 'Batya':[
  ['Show Jaeger the Bogatyrs patch','Keep the patch for Lightkeeper.'],
  ['Investigate Ryabina on Woods','Collect Strelets’ amulet and read the evacuation report.'],
  ['Search Carousel and Gnezdo on Interchange','Gather the squad’s records, postcard, recorder and code note.'],
  ['Find Moreman’s grave near ZB-016','Collect his phone, dogtag and the remaining code note.'],
  ["Listen to Moreman’s recordings","Craft both tapes at Workbench level 1 and listen to them. Use the recovered code and frequency on the Intelligence Center level 3 radio.","Craft time: 5 hours, 30 minutes per tape"],
  ['Deliver the squad keepsakes to Lightkeeper','Bring the patch, dogtag, amulet, postcard and recorder.'],
  ["Complete Voevoda’s tests","After handing over the keepsakes, wait for his radio call. Complete the skill and survival tests, then radio him again.","Time gate: ~6–24 IRL hours"],
  ['Investigate Prapor’s connection','Read the note at the BEAR camp on Lighthouse, question Prapor and locate the cultist clue on Woods or Customs.'],
  ["Read the agent network deployment report","Speak to Lightkeeper. After he prepares the papers, return in a new Lighthouse raid and read the report on the red wooden crate near his room.","Time gate: ~6–24 IRL hours"]
 ],
 'Blue Fire':[
  ['Read the EMERCOM leaflet','Ask Mechanic about the electromagnetic pulse.'],
  ['Recover the device fragment on Streets','Search the locked LexOs section or Chekannaya marked room. Bring the fragment to Mechanic.'],
  ["Install Mechanic’s device in The Lab","Plant it beside the first-floor servers in one uninterrupted interaction. Return to Mechanic for the fragment decision.","Plant time: 60 seconds"],
  ['Read the Item 1156 note','Check the TerraGroup science office on Ground Zero, the northern chalet on Lighthouse or The Lab.'],
  ['Play the three Rus Post tapes','Search the post office on Streets, including the front desk and back office.'],
  ['Read the specification in the postal van','Find the key near the rear wheel and unlock the van.']
 ],
 'Boreas':[
  ['Trace the Paradigm Shipping signal','Read the poster or investigate the signal on the Intelligence Center radio. Speak to Mechanic.'],
  ["Repair the Woods relay","Take a Toolset to the tower at the Scav bunker. Complete the repair and report to Mechanic.","Repair time: 10 seconds"],
  ['Find the shipping paperwork','Read the folder in the Lighthouse railway warehouse. Ask Mechanic about Boreas.'],
  ['Deliver the hydraulic fluid','Recover the quest AMG-10 on Reserve. If you kept the armored case, Prapor also wants three found-in-raid military power filters.'],
  ['Arrange transport through the BTR Driver','Complete his requests for your recorded BTR allegiance. Bring a marine repair kit for the hovercraft.'],
  ["Enter Icebreaker and contact the scientist","Bring the helicopter extraction payment and green flare. Get the engine room keycard from the engineer. At the helipad, allow about 40 seconds for the helicopter to arrive after firing the flare.","Raid limit: 40 minutes"],
  ["Return for the engine room and bridge","Plant the Icebreaker charge at the chained door, then step back. Use the kitchen torch and captain’s keycard as directed in the journal.","Plant time: 5 seconds"],
  ['Evacuate the scientist','Finish the Driver’s equipment and Icebreaker elimination assignments for C-3 access.'],
  ['Recover the archive','Take the three drives in C-1. Supply Mechanic’s electronics and read the archive he sends.']
 ],
 'The Labyrinth':[
  ['Discover the Labyrinth transit','Open the west-wing basement on Shoreline with the Knossos key.'],
  ["Ask Jaeger about the missing squad","Ask Jaeger about the facility. Return after his wait and claim the two Labrys access keycards from your messages. Each entry consumes one. Some walkthroughs report a wait of 36–48 hours.","Time gate: ~12–24 IRL hours"],
  ['Escape your starting chamber','Use the tools or controls in the chamber to clear its hazard.'],
  ['Trace the BEAR squad','Find Leshy’s orders near chamber 2, inspect the regroup point and recover his diary at the squad leader’s body.'],
  ['Play the scientist’s recording','Use the observation room key. Take the tape to Jaeger.'],
  ['Read the research report','Check the drainpipe near the Shoreline pier.']
 ],
 'The Unheard':[
  ['Read the Purification note','Look in the Cardinal complex on Streets or TerraGroup office 4 on Ground Zero.'],
  ['Inspect the two records in The Lab','Find the enterprise document near the dome and the fax in O23.'],
  ['Read the catalyst shipment log','Look by the floor opening on Factory.'],
  ["Recover Rzhevsky’s drive","Search the car near LexOs on Streets. Craft and read the hard drive printout at Intelligence Center level 1.","Craft time: 5 hours, 30 minutes"],
  ['Follow the fuel catalyst and A.P. leads','Complete the journal’s catalyst investigation. In The Lab inspect the whiteboard and recordings.'],
  ["Retrieve and decrypt the Sliderkey drive","Collect the Sliderkey drive and apartment key on Shoreline. Decrypt the drive at Intelligence Center level 1.","Craft time: 5 hours, 30 minutes"],
  ["Wait for news from Elektronik","Give Mechanic the decrypted drive and ₽5 million. With prior Kerman contact, expect Kerman to contact you in about 90 minutes. Otherwise, return to Mechanic after 6–12 hours.","Time gate: ~90 minutes or 6–12 IRL hours"],
  ["Read the hidden-room documents","Craft the green apartment keycard at Intelligence Center level 1. Open apartment 1 in the Cardinal complex on Streets, use the green card and read all four records.","Craft time: 2 hours, 45 minutes"]
 ],
 'They Are Already Here':[
  ['Read the Eye of the World note','Look in a marked room or at a cultist site.'],
  ['Investigate the victim’s apartment','Collect the tape and key on Lighthouse. Search apartment 5 behind Klimov mall on Streets.'],
  ['Ask Mechanic about the Eye','Eliminate a Cultist priest and read the priest’s note in a marked room.'],
  ['Trace the station pass','Search the northern Lighthouse chalet for the victim’s note and damaged pass. Read the clipping in the Woods village.'],
  ['Repair the Shoreline relay','Read the programmer’s note at the tower near Road to Customs and use a Toolset.'],
  ["Restore the station pass","Speak to Mechanic and craft the restored pass at Intelligence Center level 1.","Craft time: 3 hours, 30 minutes"],
  ['Start the ARRS servers','On Interchange restore power and cooling, install a Secure Flash drive and play the tape. Extract.'],
  ['Restore the backup before removing the drive','Return in another raid. Press the backup control under the table first. Taking the drive first can cost you the ARRS evidence.'],
  ['Read the ARRS specifications','Extract with the drive and deliver it to Mechanic.']
 ]
};
function chapterSlug(name){return name.toLowerCase().replaceAll(' ','-')}
function sideRows(name){return [[name,sideChapters[name].map(([title,how,timing],i)=>A('chapter-'+chapterSlug(name)+'-'+i,title,how,'','',timing))]]}
