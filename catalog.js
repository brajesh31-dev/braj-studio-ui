/* Original component inventory. Names and visual treatments are specific to this portfolio. */
const SETS = [
 ['loud','Rumble Press','Bold ink, halftone and print impacts','#fff1ec','#eb2246','#141b23','⚡','poster'],
 ['ink','Kinetic Ink','Spring-driven manga motion','#f2efff','#8873ef','#212146','✦','ink'],
 ['jazz','Ink Parade','Playful hand-drawn mechanical cartoons','#f0dcb5','#db463b','#241c17','◔','cartoon'],
 ['capsule','Token Arcade','Translucent tokens and playful capsule mechanisms','#f5edfa','#f159a7','#5c326a','✿','capsule'],
 ['prism','Prism Duel','Split energy fields and color collisions','#f1eff1','#ec5a45','#252539','◈','energy'],
 ['zine','Zine Frequency','Cut paper, rough tape and analog signal objects','#f9edcf','#efbd36','#252323','✂','paper'],
 ['bit','Bit Borough','Pixel art rooms and little living sprites','#efe7d1','#6e9d56','#283741','▦','pixel'],
 ['aqua','Tideglass','Glass, moving water and miniature aquatic scenes','#e4eef0','#f2a54b','#1c5f68','◉','aqua'],
 ['arcade','Coinrail','Arcade rails, bumpers and lacquered hardware','#eee7d8','#c7312f','#40635b','●','arcade'],
 ['titan','Neon Titan','Cinematic night-time city indicators','#ede9e1','#e68a57','#3c4243','◌','city'],
 ['lagoon','Sunset OS','Retro computing and sunlit optical textures','#eee9e1','#a299d8','#435c69','▣','retro'],
 ['sand','Sand Ritual','Tactile grain, ripples and smooth stone forms','#ebe8d9','#7d7663','#423e36','◔','sand'],
 ['grove','Grove Studio','Fruit hues, playful tactile produce and produce labels','#fff1e4','#ff6555','#537d4f','✿','fruit'],
 ['thread','Threadline','Fashion hardware, stitching, and woven straps','#ece8e0','#f38047','#3c3938','⌁','fabric'],
 ['pulse','Pulse Motion','Animated signal effects and unconventional states','#fff0f4','#ec565e','#252849','✷','pulse'],
 ['glass','Spectral Glass','Clear plastic, shimmering foil and acrylic edges','#f7f8f7','#62c7d6','#4b5969','◇','glass'],
 ['orbit','Orbit Loom','Luminous particles, botanical orbits and celestial patterns','#101b2b','#6aa8dd','#e6ebf0','✳','orbit'],
 ['pilot','Orbital Console','Retro flight instruments, switches and mechanical feedback','#0f1721','#f1ba56','#e6f0f3','▣','console'],
 ['relic','Relic Realm','Hand-made fantasy archive objects','#191816','#c9a66a','#f3e9d3','❖','relic'],
 ['lens','Close Focus','Wide-angle optical distortion and playful chunky controls','#f0eafa','#a398f1','#25202e','◉','lens'],
 ['object','Object Atelier','Tactile everyday devices, warm material surfaces','#f2eadd','#ac7650','#35312b','◎','object']
].map(([id,name,desc,bg,accent,ink,icon,style])=>({id,name,desc,bg,accent,ink,icon,style}));
const KINDS=[['toggle','Toggles',29],['slider','Sliders and dials',31],['button','Buttons',28],['hold','Hold to confirm',18],['choice','Checkboxes and radios',21],['tabs','Tabs and segments',11],['field','Text and passwords',19],['step','Steppers and ratings',18],['load','Loading and progress',17],['agent','Agent status',10],['note','Messages and tips',15],['list','Lists, menus and files',22],['play','Players and objects',14]].map(([id,label,count])=>({id,label,count}));
const GROUPS = {
toggle:`loud|Poster snap|switch
ink|Ink surge|switch
jazz|Bulb bloom|switch
capsule|Ticket capsule|switch
prism|Prism blink|switch
zine|Signal check|switch
zine|After-dark edition|switch
aqua|Minnow glide|fish
arcade|Coin flip rail|switch
titan|Moon moth|switch
lagoon|Daybreak terminal|switch
sand|Pebble drift|switch
grove|Citrus slice|switch
thread|Strap clasp|switch
pulse|Circuit latch|switch
pulse|Claw eclipse|switch
pilot|Launch interlock|switch
relic|Round portal|switch
relic|Fractured relic|switch
relic|Star crystal|switch
relic|Bronze chime|switch
relic|Lunar hook|switch
relic|Iron clasp|switch
relic|Bridge lever|switch
relic|Gilded trumpet|switch
orbit|Petal orbit|switch
orbit|Jelly constellation|switch
orbit|Lunar dust|switch
lens|Fisheye switch|switch`,
slider:`loud|Ink volume|range
loud|Poster range|dual
loud|Signal knob|dial
ink|Comet slide|range
ink|Momentum wheel|dial
jazz|Slide whistle|range
prism|Light balance|range
aqua|Glass wiper|range
arcade|Neon lamp rail|range
titan|Thunder level|range
titan|Frame trimmer|dual
titan|City wheel|dial
lagoon|Water spectrum|multi
lagoon|Pool shimmer|range
sand|Bamboo trace|range
thread|Woven track|range
pulse|Ripple gain|range
pulse|Tunnel timer|range
glass|Refraction ruler|range
glass|Liquid paddle|range
glass|Click track|range
pilot|Auxiliary gain|range
relic|Moonlit basin|range
relic|Twin bronze horses|dual
relic|Canal sluice|range
relic|Clockwork wheel|dial
orbit|Petal trail|range
orbit|Moon dial|dial
orbit|Lunar rail|range
orbit|Gravity compass|dial
lens|Optical stretch|range`,
button:`loud|Type strike|action
loud|Ink heart|like
ink|Impact stamp|action
ink|Flash copy|copy
jazz|Cherry tap|action
capsule|Ticket plunger|action
prism|Photon burst|action
prism|Prism copy|copy
zine|Pocket bookmark|like
zine|Press jam|action
zine|Transfer sheet|copy
bit|Courier raven|action
aqua|Feed pellet|action
arcade|Launch lane|action
arcade|Drain pocket|undo
arcade|Three bumpers|action
lagoon|System notice|dialog
thread|Canvas label|action
pulse|Pulse erase|undo
pulse|Save pulse|action
pulse|Phantom submit|action
pulse|Seed pocket|action
glass|Iridescent pass|action
object|Mechanical key|action
relic|Beacon stones|action
orbit|Lunar favorite|like
lens|Optic purchase|action
lens|Lens dispatch|action`,
hold:`loud|Pull to approve|hold
loud|Ink erase hold|hold
ink|Charge confirmation|hold
prism|Vortex lock|hold
bit|Treasure release|hold
aqua|Water drain|hold
titan|Cabin dispatch|hold
grove|Fruit pedestal|hold
pulse|Light-ready commit|hold
object|Seal press|hold
pilot|Engine ignition|hold
relic|Sky portal|hold
relic|Night moth|hold
relic|Reservoir gate|hold
relic|Vault hatch|hold
relic|Ember opening|hold
orbit|Orbit release|hold
lens|Perspective confirm|hold`,
choice:`loud|Ink selection|check
ink|Slice check|check
ink|Ring radio|radio
jazz|Cartoon slap check|check
jazz|Sleepy radio|radio
prism|Prism parry|check
prism|Homing light|radio
aqua|Moss bubble choice|check
arcade|Drop targets|check
titan|Octopus list|check
titan|Marquee times|radio
titan|Weather keys|radio
grove|Color orchard|radio
thread|Stamp mark|check
glass|Clear dome check|check
glass|Lenticular disc|radio
pilot|Systems check|check
pilot|Drive selection|radio
relic|Ivory keys|radio
orbit|Lunar picker|radio
lens|Fisheye check|check`,
tabs:`loud|Printed panels|tabs
ink|Motion chapters|tabs
ink|Velocity segment|tabs
jazz|Folder parade|tabs
prism|Prism slices|tabs
aqua|Three pools|tabs
lagoon|Terminal channels|tabs
thread|Pull tabs|tabs
glass|Acrylic segments|tabs
pilot|Screen selector|tabs
orbit|Lunar sectors|tabs`,
field:`loud|Typewriter field|text
loud|Poster passcode|pin
ink|Dust trail input|text
ink|Streak composer|textarea
ink|Chain code|pin
jazz|Ink nib field|text
prism|Charged field|text
zine|Private note|password
bit|Tower lock|password
aqua|Reef search|search
titan|Gate passphrase|password
sand|Sand signature|signature
thread|Woven label|text
pulse|Pulse email|email
pulse|Metal privacy|password
glass|Clear field|text
pilot|Pilot callsign|text
relic|Enchanter lock|password
lens|Optic privacy|password`,
step:`loud|Printed counter|step
loud|Burst stars|rating
ink|Impact stars|rating
ink|Kinetic count|step
ink|Slash sequence stars|rating
jazz|Cartoon chorus|rating
capsule|Ticket stars|rating
zine|Gold foil rating|rating
aqua|Fish counter|step
arcade|Paddle count|step
titan|Lantern stars|rating
titan|Creature counter|step
grove|Berry rail|step
glass|Crystal counter|step
pilot|Time counter|step
relic|Council stars|rating
relic|Leaf parcels|step
orbit|Lunar stars|rating`,
load:`loud|Press meter|progress
loud|Ink countdown|countdown
ink|Storm meter|progress
jazz|Glass thermometer|progress
capsule|Token spinner|spinner
prism|Prism charge|progress
bit|Tavern fill|progress
bit|Rune spin|spinner
aqua|Tank fill|progress
titan|Tower bars|progress
thread|Acrylic fill|progress
glass|Cell stack|progress
glass|Shining rod|progress
glass|Orbit wheel|spinner
pilot|System meter|progress
relic|Rune orbit|spinner
lens|Focal loader|spinner`,
agent:`loud|Ink thinking orb|agent
ink|Momentum agent|agent
bit|Desk sage|agent
titan|Cicada console|agent
lagoon|Garden statue|agent
sand|Raked stone|agent
pilot|Systems assistant|agent
relic|Sentinel eye|agent
orbit|Planet satellites|agent
lens|Focal assistant|agent`,
note:`loud|Big print toast|toast
loud|Printed chat|chat
loud|Paper bell|notify
ink|Smear alert|toast
ink|Speech puff|tooltip
ink|Landing dialog|dialog
ink|Stacked letters|notify
ink|Scroll popover|pop
jazz|Toast machine|toast
jazz|Bird hint|tooltip
prism|Light flash alert|toast
thread|Sealed notice|toast
pulse|Violet message|toast
pilot|Status warning|toast
lens|Wide type|chat`,
list:`loud|Printed inbox|list
loud|Big menu|menu
loud|Paper upload|file
ink|Impact upload|file
ink|Rapid commands|command
ink|Ink select|menu
ink|Liquid refresh|refresh
ink|Wind deck|deck
ink|Fold accordion|accordion
ink|Magnetic list|sort
capsule|Token claw|menu
capsule|Capsule intake|file
prism|Prism intake|file
zine|Casting board|list
zine|Paper queue|sort
zine|Crop reveal|deck
titan|Torn fold|accordion
titan|City intake|file
pulse|Elastic refresh|refresh
pulse|Levitation sort|sort
relic|Ring selector|menu
relic|Sailing deck|deck`,
play:`loud|Push to speak|hold
zine|Night frequency|media
zine|Studio microphone|record
titan|Film rail|media
lagoon|CD console|media
object|Pocket recorder|media
object|Instant snapshot|camera
object|Disc player|media
object|Foil collector|pack
object|Brass flame|lighter
relic|Leaf clock|timer
relic|Branch player|media
orbit|Lunar timer|timer
lens|Wide talk|hold`};
const COMPONENTS=KINDS.flatMap(k=>GROUPS[k.id].split('\n').map((row,i)=>{const[set,name,variant]=row.split('|');return {id:k.id+'-'+(i+1),set,name,variant,kind:k.id,description:({toggle:'A two-state mechanism. Toggle it and watch the physical scene respond.',slider:'A direct-manipulation value control with live feedback and a bounded range.',button:'A responsive action with visual anticipation, impact and confirmation.',hold:'Hold to confirm. Release early to cancel without changing the value.',choice:'Choose an option, with native keyboard semantics and visual feedback.',tabs:'Switch between real panels with an animated selected state.',field:'Editable input with local validation and visible interaction states.',step:'Increment, decrement or rate within a defined range.',load:'Start, pause and reset an explicit local progress demonstration.',agent:'Select a simulated state; the visual scene reacts to it.',note:'Trigger a local message, dialog or hint, then dismiss it.',list:'Select, reorder or disclose items with accessible native controls.',play:'An operable local object with visual state, timing, or controls.'})[k.id]}}));
const COMPONENT_DETAILS = {"toggle-26": "A flower made of luminous points gathers from the switch into a rose. Toggle it off to watch the petals return to the base.", "toggle-27": "Three independently switched jellyfish glow in cool blue, warm gold and pink; their dotted tendrils appear and disappear with each state.", "toggle-28": "A rounded silver particle switch slides its textured moon between the off and active states.", "slider-27": "Drag the illuminated rail to open or close the projected flower. The particle bloom follows the actual range value.", "slider-28": "Drag around a circular silver dial to fill the amber arc. The center displays the current value.", "slider-29": "Move the small textured sphere along the luminous rail to change the range. Gold points mark the filled portion.", "slider-30": "A movable moon travels around concentric orbital rings; the illuminated arcs respond to the selected angle.", "button-26": "Select the outlined star to favorite the item. The glowing counter increments and returns when toggled again.", "hold-17": "Hold the illuminated pill until the confirmation progress completes; release early to cancel. Reset restores the deleted state.", "choice-20": "Select one of five miniature planets. The orbit ring highlights the selection and its name appears below.", "tabs-11": "Switch between Day, Week and Month in a silver particle track, with a warm gold selected segment.", "step-18": "Choose one to five luminous moon disks as a rating. The warm filled disks indicate the current score.", "agent-9": "A planet and moving satellites accompany a local simulated agent status; cycle its state from ready to complete.", "play-13": "A fifteen-second hourglass with falling amber points. Tap to start or pause, and reset to return to the beginning.", "toggle-2": "A two-state switch with hand-drawn anticipation and a spring-driven impact as its thumb changes position.", "slider-4": "Drag a slider whose movement creates a visual comet trail and settles into its new range value.", "button-3": "Activate the button to trigger a concentrated ink impact before it settles back to its resting appearance.", "choice-2": "Choose a checked state and watch a short illustrated slash action signal the change.", "slider-19": "A clear lens moves along a perforated ruler, revealing the live numerical range value under the glass.", "slider-20": "A luminous rail fills with iridescent color as the square glass paddle moves across its range.", "slider-21": "Six etched detents represent sizes from XS to XXL. Select a position to illuminate its green lens.", "button-23": "An ivory holographic card changes its activation state and reference number when pressed. The foil shifts with pointer motion.", "choice-15": "A rounded transparent dome shows the checkbox state as the etched surface changes to a colored check.", "choice-16": "Choose between three translucent discs. The selected disc gains a reflective holographic center.", "tabs-9": "Select Day, Week or Month. A clear pill moves its highlighted selection across three segments.", "field-16": "A perforated translucent pass label accepts editable text inside its softly beveled frame.", "step-14": "Increase or decrease quantity with the raised circular lens buttons. The large counter reflects the real quantity.", "load-12": "Ten transparent cells show discrete progress. Activate the indicator to advance or restart the local value.", "load-13": "An iridescent fill glides along a thin transparent sync rod as the actual progress increases.", "load-14": "Eight translucent orbit beads animate in sequence. Tap to pause and resume the independent loading indicator."};
for(const c of COMPONENTS){if(COMPONENT_DETAILS[c.id])c.description=COMPONENT_DETAILS[c.id];}
const PROJECTS={
interfaces:SETS.filter(s=>!['loud','lens','object'].includes(s.id)).map(s=>({id:s.id,name:s.name,desc:s.desc,set:s.id,kind:'interface'})),
worlds:[
{id:'skyline',name:'Drift City',desc:'A layered sky city you can look around, with moving clouds and a changing atmosphere.',kind:'world',variant:'parallax'},
{id:'night',name:'Midnight Terrace',desc:'A neon skyline you can turn from dusk to a bright electric night.',kind:'world',variant:'night'},
{id:'paint',name:'Living Canvases',desc:'A series of original illustrated spaces explored with layered depth.',kind:'world',variant:'parallax'},
{id:'garden',name:'Garden of Echoes',desc:'A quiet interactive landscape with mist, leaves and a moving viewpoint.',kind:'world',variant:'garden'},
{id:'journal',name:'Paper Horizons',desc:'A digital sketchbook with turnable pages and a tiltable cover.',kind:'world',variant:'book'},
{id:'winter',name:'Snow Street',desc:'A quiet winter scene with interactive snowfall and a brush to clear the way.',kind:'world',variant:'snow'}],
'tech-demos':[
{id:'depth',name:'Depth Frames',desc:'Move a layered image with your pointer or touch and inspect the parallax.',kind:'demo',variant:'parallax'},
{id:'objects',name:'Pocket Workshop',desc:'A gallery of physical controls and simulated mechanical objects.',kind:'interface',set:'object'},
{id:'canvas',name:'Brush Replay',desc:'Use the timeline to replay an original local painting process.',kind:'demo',variant:'painting'},
{id:'agent-flow',name:'Signal Desk',desc:'A simulated agent work queue with visible steps and local sample output.',kind:'demo',variant:'agent'},
{id:'connections',name:'Link Atlas',desc:'A local prototype illustrating how related records can be organized.',kind:'demo',variant:'graph'}],
games:[
{id:'lantern',name:'Lantern Run',desc:'A playable castle platform trial where failed attempts leave stepping remnants.',kind:'game',variant:'maze'},
{id:'kick',name:'Street Rhythm',desc:'Time an arcade movement and earn points for precise inputs.',kind:'game',variant:'timing'},
{id:'spin',name:'Color Turntable',desc:'A playable tabletop spin-art machine. Pick colors and draw as the disk turns.',kind:'game',variant:'spin'},
{id:'pop',name:'Pop Pocket',desc:'A tactile field of bubbles. Pop them, track the count, and reset.',kind:'game',variant:'bubble'},
{id:'survivor',name:'Moonlight Dash',desc:'A top-down arcade survival prototype. Move, collect and avoid moving obstacles.',kind:'game',variant:'survivor'}]
};
