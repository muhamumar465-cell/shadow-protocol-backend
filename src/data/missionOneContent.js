// Defines Mission 1 dialogue, prompts, objectives, and scene content.
// Static Mission 1 presentation content. Gameplay services decide when each event is shown.
export const missionOneContent = {
  mission: {
    id: 1,
    title: "A City on Edge",
    day: 1,
    time: "Afternoon",
    location: "East junction"
  },
  briefing: "Three evacuation buses are stuck beside a burning apartment block. Restore radio contact before the fire reaches the junction.",
  objectives: {
    main: "Clear both rooftops and destroy the jammer.",
    optional: "Take the technician’s tablet while the jammer is still online."
  },
  events: {
    opening: [
      { type: "scene_direction", text: "Black screen. Two short hisses. A door catches. Cut to the driver’s mirror. Someone in the first row is holding a pair of slippers on their knees. Beyond the glass, smoke rolls over a line of parked cars." },
      { type: "dialogue", speaker: "Bus One", text: "Dispatch, I’ve got forty on mine. Last two are aboard the third bus." },
      { type: "dialogue", speaker: "Fire Chief", text: "Everyone’s accounted for. I need that kerb for the ladder truck." },
      { type: "scene_direction", text: "On a roof above, Strider watches Unit 14 stop cross traffic." },
      { type: "dialogue", speaker: "Ren", text: "Fourteen’s holding the junction. Wait for the wave." },
      { type: "scene_direction", text: "The officer gets into the car. The lights go dark. The car turns away." },
      { type: "dialogue", speaker: "Bus One", text: "Dispatch? Fourteen’s pulling away. Am I supposed to wait?" },
      { type: "dialogue", speaker: "Ren", text: "Fourteen, return to the east junction." },
      { type: "screen_insert", text: "Static. A second call gets no answer. The driver’s voice breaks through in pieces." },
      { type: "dialogue", speaker: "Bus One", text: "…forty people here. Do I go?" },
      { type: "dialogue", speaker: "Strider", text: "I’m above the junction. Looks clear from here. I can wave him through." },
      { type: "dialogue", speaker: "Ren", text: "From up there, can you actually see behind the bus?" },
      { type: "scene_direction", text: "A bicycle emerges from the blind side of the bus. Strider lowers his arm." },
      { type: "dialogue", speaker: "Strider", text: "No. Hang on. Who told Fourteen to leave?" },
      { type: "screen_insert", text: "UNIT 14 · EAST JUNCTION → MERCER STREET\nPROTECTED PROPERTY · TIER 1\nDISPATCHED BY REN" },
      { type: "dialogue", speaker: "Ren", text: "According to this screen… me." },
      { type: "dialogue", speaker: "Strider", text: "Ren?" },
      { type: "dialogue", speaker: "Ren", text: "I haven’t changed anything. Fourteen, respond, please." },
      { type: "dialogue", speaker: "Strider", text: "There’s a guy on the roof across from me. Something’s wired into the antenna." },
      { type: "dialogue", speaker: "Ren", text: "That might explain the static. Can you get up there? I need those drivers back on the line." }
    ],
    approachRoof: [
      { type: "prompt", trigger: "first_entry", text: "Make your way to the approach roof." },
      { type: "screen_text", text: "The bus stays visible below on the approach." },
      { type: "dialogue", speaker: "Raider 1", text: "He’s headed for our roof." },
      { type: "dialogue", speaker: "Raider 2", text: "Keep him off the next roof." }
    ],
    firstRoofCleared: [
      { type: "dialogue", speaker: "Bus One", text: "…can’t see round the corner…" },
      { type: "dialogue", speaker: "Strider", text: "Hold on, Bus One. I’m trying to get your radio back." },
      { type: "screen_text", text: "He gets only static back." },
      { type: "checkpoint", text: "Checkpoint 1" },
      { type: "prompt", text: "Head to the antenna roof." }
    ],
    relayRoofArrival: [
      { type: "dialogue", speaker: "Technician", text: "How long?" },
      { type: "dialogue", speaker: "Armoured guard", text: "Till the entry seals. Four oh nine." },
      { type: "dialogue", speaker: "Technician", text: "That’s a long minute." },
      { type: "screen_text", text: "The tablet is plugged into the jammer." },
      { type: "prompt", text: "Shutting down the jammer wipes the work order. Defeat the technician to take the tablet." }
    ],
    technicianCharging: [
      { type: "dialogue", speaker: "Strider", text: "He’s still feeding power into it." }
    ],
    technicianInterrupted: [
      { type: "dialogue", speaker: "Ren", text: "His signal just dropped." }
    ],
    technicianDefeatedJammerLive: [
      { type: "dialogue", speaker: "Ren", text: "…tablet… still connected…" }
    ],
    tabletRecovered: [
      { type: "screen_insert", text: "WORK ORDER · HOLD EAST UNTIL DISPATCH ENTRY SEALS\nANNEX 3 · 23:40 · LOADING PLAN ATTACHED" },
      { type: "dialogue", speaker: "Strider", text: "There’s an instruction here. ‘Hold East until the entry seals.’ Ren, they weren’t just blocking your radio." }
    ],
    jammerDestroyedTabletUnavailable: [
      { type: "screen_insert", text: "The tablet clears to a blank service screen." },
      { type: "dialogue", speaker: "Strider", text: "The tablet’s blank. Whatever was on it is gone." }
    ],
    jammerShutdown: [
      { type: "dialogue", speaker: "Ren", text: "Bus One, do you hear me?" },
      { type: "dialogue", speaker: "Bus One", text: "Loud and clear." },
      { type: "dialogue", speaker: "Ren", text: "Get the chief on your blind side. Move when he signals. Two and Three, follow him." },
      { type: "dialogue", speaker: "Bus One", text: "Chief’s there. We’re moving." },
      { type: "conditional_prompt", condition: "fight_still_running", text: "Finish the fight before the next scene." }
    ],
    closing: [
      { type: "scene_direction", text: "The last bus turns. Strider opens the dead case. A label is stuck to the underside of a reused board." },
      { type: "screen_insert", text: "RELAY 07 · DOCK AUTHORITY · ANNEX 3 · RETIRED\nLAST QUEUED JOB · STAGE 2 · 23:40" },
      { type: "dialogue", speaker: "Strider", text: "There’s a label under the board. Dock Authority, Annex Three. Something else is scheduled for eleven forty tonight." },
      { type: "dialogue", speaker: "Ren", text: "Bus One’s just checked in. All three are at the relief centre. Everyone’s safe." },
      { type: "dialogue", speaker: "Strider", text: "Good. I can talk to your supervisor if you need me to." },
      { type: "dialogue", speaker: "Ren", text: "He’s asking why I sent Fourteen away in the first place." },
      { type: "dialogue", speaker: "Strider", text: "You didn’t." },
      { type: "dialogue", speaker: "Ren", text: "I know. But the entry sealed at four oh nine, and my name is right there." },
      { type: "conditional_dialogue", condition: "tablet_recovered", speaker: "Strider", text: "I kept the tablet. At least there’s something we can show him. There’s a loading plan on it too." },
      { type: "conditional_dialogue", condition: "tablet_recovered", speaker: "Ren", text: "Send me a copy. Don’t lose the original." },
      { type: "conditional_dialogue", condition: "tablet_not_recovered", speaker: "Ren", text: "I looked up Annex Three. The city gave up the lease two years ago. Why are they still unloading crates there?" },
      { type: "conditional_dialogue", condition: "tablet_not_recovered", speaker: "Strider", text: "Guess I’ll find out tonight." },
      { type: "conditional_dialogue", condition: "tablet_not_recovered", speaker: "Ren", text: "Be careful." },
      { type: "screen_insert", text: "EAST DESK · WRITTEN ACCOUNT REQUIRED BY END OF SHIFT" },
      { type: "dialogue", speaker: "Ren", text: "Before you go… I need to write a statement. What did you actually see?" },
      { type: "dialogue", speaker: "Strider", text: "The car left. I heard you call it back." },
      { type: "dialogue", speaker: "Ren", text: "Good. Write that down. Just what you saw and heard." },
      { type: "scene_direction", text: "Cut to the docks at dusk. Strider settles in above the loading yard." }
    ]
  }
};
