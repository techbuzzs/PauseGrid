import type { WordNestPuzzle } from '../types/game';
import { daysSinceEpoch } from './date';

export const WORD_NEST_PUZZLES: WordNestPuzzle[] = [
  {
    id: 'wn-01',
    center: 'R',
    outer: ['A', 'E', 'G', 'N', 'S', 'T'],
    words: [
      'AGREE', 'ANGER', 'AREA', 'AREAS', 'ARENA', 'ARTS', 'EAGER', 'EARN',
      'EARNS', 'EARS', 'EATER', 'ENTER', 'ERASE', 'GEAR', 'GEARS', 'GENRE',
      'GRAN', 'GRANT', 'GRANTS', 'GRASS', 'GRATE', 'GRATES', 'GREAT', 'GREEN',
      'GREET', 'NEAR', 'NEARS', 'RAGE', 'RANG', 'RANGE', 'RANGES', 'RANT',
      'RANTS', 'RARER', 'RATE', 'RATES', 'REAR', 'RENT', 'RENTS', 'RESET',
      'REST', 'RESTS', 'SANER', 'SEAR', 'SNARE', 'SNEER', 'STAR', 'STARE',
      'STARS', 'START', 'STEER', 'STERN', 'STRANGE', 'TARE', 'TEAR', 'TEARS',
      'TERN', 'TERRA', 'TERSE', 'TREAT', 'TREE', 'TREES',
    ],
    pangrams: ['STRANGE'],
  },
  {
    id: 'wn-02',
    center: 'A',
    outer: ['E', 'L', 'N', 'P', 'S', 'T'],
    words: [
      'ANTS', 'APES', 'APPLE', 'ASSET', 'ATLAS', 'EASE', 'EASEL', 'EAST',
      'EATEN', 'EATS', 'LANE', 'LANES', 'LAPEL', 'LAPSE', 'LATE', 'LATTE',
      'LEAN', 'LEANS', 'LEANT', 'LEAP', 'LEAPS', 'LEAPT', 'LEASE', 'LEAST',
      'NAPE', 'NASAL', 'NATAL', 'NEAP', 'NEAT', 'PALE', 'PALES', 'PANE',
      'PANEL', 'PANS', 'PANT', 'PANTS', 'PAPAL', 'PAST', 'PASTA', 'PASTE',
      'PEAL', 'PEAS', 'PEAT', 'PENAL', 'PETAL', 'PLAN', 'PLANE', 'PLANES',
      'PLANET', 'PLANETS', 'PLANS', 'PLANT', 'PLANTS', 'PLATE', 'PLATES', 'PLEA',
      'PLEAS', 'PLEAT', 'SALE', 'SALSA', 'SALT', 'SANE', 'SATE', 'SEAL',
      'SEAT', 'SLANT', 'SLAP', 'SLAT', 'SLATE', 'SNAP', 'SPAN', 'SPAT',
      'SPLAT', 'STALE', 'STALL', 'STATE', 'STEAL', 'TALE', 'TALES', 'TAPE',
      'TAPES', 'TASTE', 'TEAL', 'TEAS', 'TEASE',
    ],
    pangrams: ['PLANETS'],
  },
  {
    id: 'wn-03',
    center: 'I',
    outer: ['G', 'M', 'N', 'O', 'R', 'S'],
    words: [
      'GINS', 'GOING', 'GRIN', 'GRINS', 'GROIN', 'GROINS', 'INNS', 'IRON',
      'IRONS', 'MINI', 'MINIM', 'MINIS', 'MINOR', 'MINORS', 'MORNING', 'MORNINGS',
      'NOIR', 'ONION', 'ONIONS', 'ORIGIN', 'ORIGINS', 'RIGOR', 'RIMS', 'RING',
      'RINGS', 'SIGN', 'SIGNS', 'SING', 'SINGS', 'SINS',
    ],
    pangrams: ['MORNINGS'],
  },
  {
    id: 'wn-04',
    center: 'O',
    outer: ['C', 'E', 'M', 'P', 'R', 'S'],
    words: [
      'COME', 'COMES', 'COMPOSER', 'COPE', 'COPES', 'COPS', 'CORE', 'CORES',
      'CORP', 'CROP', 'CROPS', 'CROSS', 'ERROR', 'MEMO', 'MOOSE', 'MORE',
      'MOSS', 'ORES', 'POEM', 'POEMS', 'POOR', 'POPS', 'PORE', 'PORES',
      'POSE', 'POSER', 'POSSE', 'PROM', 'PROMS', 'PROP', 'PROPS', 'PROS',
      'PROSE', 'REPO', 'ROME', 'ROOM', 'ROPE', 'ROPES', 'ROSE', 'SCOOP',
      'SCOPE', 'SCOPES', 'SCORE', 'SCORES', 'SOME', 'SORE', 'SPORE', 'SPORES',
    ],
    pangrams: ['COMPOSER'],
  },
  {
    id: 'wn-05',
    center: 'E',
    outer: ['A', 'B', 'H', 'R', 'S', 'T'],
    words: [
      'AREA', 'ASSET', 'BARE', 'BARES', 'BASE', 'BEAR', 'BEARS', 'BEAST',
      'BEAT', 'BEATS', 'BEER', 'BERTH', 'BEST', 'BETA', 'BREATH', 'BREATHE',
      'BREATHS', 'EARS', 'EARTH', 'EASE', 'EAST', 'EATER', 'EATS', 'ERAS',
      'ERASE', 'ETHER', 'HARE', 'HARES', 'HASTE', 'HATE', 'HATER', 'HATES',
      'HEAR', 'HEARS', 'HEART', 'HEAT', 'HEATH', 'HEATS', 'HERB', 'HERBS',
      'HERE', 'HERS', 'RARER', 'RATE', 'RATES', 'REAR', 'REBAR', 'REHAB',
      'RESET', 'REST', 'SATE', 'SEAR', 'SEAT', 'SHARE', 'SHEAR', 'SHEER',
      'SHEET', 'STARE', 'STATE', 'STEER', 'TARE', 'TASTE', 'TEAR', 'TEARS',
      'TEASE', 'TEETH', 'TERRA', 'TERSE', 'THERE', 'THESE', 'THETA', 'THREE',
      'TREAT', 'TREE',
    ],
    pangrams: ['BREATHS'],
  },
  {
    id: 'wn-06',
    center: 'L',
    outer: ['A', 'C', 'D', 'E', 'I', 'M'],
    words: [
      'CALM', 'CALMED', 'CAMEL', 'CLAD', 'CLAIM', 'CLAIMED', 'CLAM', 'DALE',
      'DEAL', 'DELI', 'DIAL', 'IDEAL', 'IDLE', 'LACE', 'LACED', 'LADLE',
      'LAID', 'LAME', 'LEAD', 'LILAC', 'LLAMA', 'MAIL', 'MALE', 'MALL',
      'MEAL', 'MEDAL', 'MELD', 'MELEE', 'MILD', 'MILE', 'MILL',
    ],
    pangrams: ['CLAIMED'],
  },
  {
    id: 'wn-07',
    center: 'T',
    outer: ['A', 'L', 'O', 'P', 'R', 'S'],
    words: [
      'ALTO', 'APART', 'ARTS', 'ATLAS', 'ATOP', 'LAST', 'LOTS', 'OATS',
      'OPTS', 'PART', 'PARTS', 'PAST', 'PASTA', 'PASTOR', 'PASTORAL', 'PATROL',
      'PATS', 'PLOT', 'PLOTS', 'PORT', 'PORTAL', 'PORTS', 'POST', 'POTS',
      'RATS', 'ROAST', 'ROOST', 'ROOT', 'ROTA', 'ROTOR', 'SALT', 'SLAT',
      'SLOT', 'SORT', 'SPAT', 'SPLAT', 'SPORT', 'SPOT', 'STALL', 'STAR',
      'START', 'STOOL', 'STOOP', 'STOP', 'STRAP', 'TALL', 'TAROT', 'TARP',
      'TOAST', 'TOPS', 'TORSO', 'TOTAL', 'TRAP', 'TRAPS', 'TROLL', 'TROOP',
    ],
    pangrams: ['PASTORAL'],
  },
  {
    id: 'wn-08',
    center: 'N',
    outer: ['A', 'D', 'E', 'I', 'M', 'R'],
    words: [
      'AMEN', 'ARENA', 'DARN', 'DEAN', 'DINE', 'DINED', 'DINER', 'DRAIN',
      'EARN', 'ENDED', 'INANE', 'INNER', 'MAIN', 'MANE', 'MANIA', 'MARINA',
      'MARINE', 'MARINER', 'MEAN', 'MEND', 'MIND', 'MINE', 'MINED', 'MINER',
      'MINIM', 'NADIR', 'NAME', 'NAMED', 'NEAR', 'NERD', 'NINE', 'RAIN',
      'RAINED', 'RAMEN', 'REIN', 'REMAIN', 'REMAINED', 'REMIND', 'REND', 'RIND',
    ],
    pangrams: ['REMAINED'],
  },
  {
    id: 'wn-09',
    center: 'A',
    outer: ['C', 'D', 'E', 'N', 'O', 'R'],
    words: [
      'ACNE', 'ACORN', 'ACORNED', 'ACRE', 'ADORE', 'ADORED', 'ADORN', 'ADORNED',
      'AERO', 'ARCADE', 'AREA', 'ARENA', 'CANE', 'CANOE', 'CARD', 'CARE',
      'CARED', 'CEDAR', 'COCOA', 'CRANE', 'DANCE', 'DANCER', 'DARE', 'DARED',
      'DARN', 'DEAR', 'DREAD', 'EARN', 'NEAR', 'OCEAN', 'ORCA', 'RACE',
      'RACED', 'RACER', 'RADAR', 'RARER', 'READ', 'ROAD', 'ROAR',
    ],
    pangrams: ['ACORNED'],
  },
  {
    id: 'wn-10',
    center: 'O',
    outer: ['E', 'F', 'L', 'R', 'S', 'W'],
    words: [
      'ERROR', 'FLOOR', 'FLOSS', 'FLOW', 'FLOWER', 'FLOWERS', 'FOOL', 'FOOLS',
      'FOWL', 'FOWLS', 'LOOSE', 'LORE', 'LOSE', 'LOSER', 'LOWER', 'LOWERS',
      'OFFER', 'OWES', 'OWLS', 'ROLE', 'ROLES', 'ROLL', 'ROOF', 'ROSE',
      'ROWER', 'ROWS', 'SLOW', 'SLOWER', 'SOLE', 'SORE', 'SOWER', 'SWORE',
      'WOLF', 'WOOER', 'WOOL', 'WORE', 'WORSE',
    ],
    pangrams: ['FLOWERS'],
  },
  {
    id: 'wn-11',
    center: 'C',
    outer: ['A', 'H', 'N', 'O', 'R', 'S'],
    words: [
      'ANCHOR', 'ANCHORS', 'ARCH', 'ARCHON', 'CARS', 'CASH', 'CHAR', 'COACH',
      'COCOA', 'CORN', 'CORNS', 'CRASH', 'CROSS', 'NACHOS', 'ORCA', 'RANCH',
      'RANCHO', 'ROACH', 'SCAN', 'SCAR', 'SCARS', 'SCORN',
    ],
    pangrams: ['ANCHORS'],
  },
  {
    id: 'wn-12',
    center: 'I',
    outer: ['G', 'H', 'L', 'N', 'T', 'Y'],
    words: [
      'GILT', 'GLINT', 'HILL', 'HILLY', 'HILT', 'HINT', 'INLY', 'LIGHT',
      'LIGHTLY', 'LINING', 'LINT', 'LYING', 'NIGH', 'NIGHT', 'NIGHTLY', 'NINNY',
      'NINTH', 'THIGH', 'THIN', 'THING', 'TIGHT', 'TILL', 'TILT', 'TINY',
      'TYING',
    ],
    pangrams: ['NIGHTLY'],
  },
  {
    id: 'wn-13',
    center: 'E',
    outer: ['A', 'C', 'D', 'L', 'N', 'R'],
    words: [
      'ACNE', 'ACRE', 'AREA', 'ARENA', 'CALENDAR', 'CANE', 'CARE', 'CARED',
      'CEDAR', 'CLEAN', 'CLEAR', 'CLEARED', 'CRADLE', 'CRANE', 'DANCE', 'DANCER',
      'DARE', 'DARED', 'DEAL', 'DEAN', 'DEAR', 'DREAD', 'EARL', 'EARN',
      'ELDER', 'ENDED', 'LACE', 'LACED', 'LADE', 'LADEN', 'LADLE', 'LANCE',
      'LANCED', 'LANE', 'LEAD', 'LEADER', 'LEAN', 'LEARN', 'LEND', 'NEAR',
      'RACE', 'RACED', 'RACER', 'RARER', 'READ', 'REAL', 'REEL', 'RENAL',
      'REND',
    ],
    pangrams: ['CALENDAR'],
  },
  {
    id: 'wn-14',
    center: 'A',
    outer: ['E', 'G', 'M', 'N', 'R', 'T'],
    words: [
      'AGENT', 'AGREE', 'AMEN', 'ANGER', 'AREA', 'ARENA', 'EAGER', 'EARN',
      'EATEN', 'EATER', 'GAME', 'GAMER', 'GARMENT', 'GATE', 'GEAR', 'GNAT',
      'GRAM', 'GRAN', 'GRANT', 'GRATE', 'GREAT', 'MAGMA', 'MAGNET', 'MANAGER',
      'MANE', 'MARE', 'MATE', 'MEAN', 'MEANT', 'MEAT', 'MEGA', 'NAME',
      'NEAR', 'NEAT', 'RAGE', 'RAMEN', 'RANG', 'RANGE', 'RANT', 'RARER',
      'RATE', 'REAM', 'REARM', 'TAME', 'TAMER', 'TANG', 'TARE', 'TEAM',
      'TEAR', 'TERRA', 'TRAM', 'TREAT',
    ],
    pangrams: ['GARMENT'],
  },
  {
    id: 'wn-15',
    center: 'O',
    outer: ['B', 'E', 'L', 'R', 'S', 'T'],
    words: [
      'BLOT', 'BLOTS', 'BOLE', 'BOLSTER', 'BOLT', 'BOLTS', 'BOOST', 'BORE',
      'BORES', 'ERROR', 'LOBE', 'LOBES', 'LOBSTER', 'LOBSTERS', 'LOOSE', 'LORE',
      'LOSE', 'LOSER', 'LOST', 'LOTS', 'OBESE', 'ORES', 'OTTER', 'RETRO',
      'ROBE', 'ROBES', 'ROBOT', 'ROLE', 'ROLES', 'ROOST', 'ROSE', 'ROTOR',
      'ROTS', 'SLOB', 'SLOT', 'SOBER', 'SORE', 'SORT', 'STOLE', 'STOOL',
      'STORE', 'TOES', 'TOLL', 'TORE', 'TORSO', 'TROLL',
    ],
    pangrams: ['BOLSTER', 'LOBSTER', 'LOBSTERS'],
  },
  {
    id: 'wn-16',
    center: 'T',
    outer: ['C', 'E', 'L', 'R', 'S', 'U'],
    words: [
      'CLUSTER', 'CLUSTERS', 'CREST', 'CRUST', 'CUTE', 'CUTS', 'ELECT', 'ERECT',
      'LECTURE', 'LEST', 'LETS', 'LUST', 'LUTE', 'LUTES', 'RECUT', 'RESET',
      'REST', 'RESULT', 'RESULTS', 'RUST', 'RUSTLE', 'RUTS', 'SECT', 'SLEET',
      'STEEL', 'STEER', 'STRUT', 'TELL', 'TERSE', 'TEST', 'TREE', 'TRUCE',
      'TRUE', 'TRUER', 'TRUSS', 'TRUST', 'TULLE', 'TURTLE', 'UTTER',
    ],
    pangrams: ['CLUSTER', 'CLUSTERS'],
  },
  {
    id: 'wn-17',
    center: 'A',
    outer: ['B', 'E', 'L', 'M', 'P', 'R'],
    words: [
      'ABLE', 'ALARM', 'AMBER', 'AMPLE', 'APPLE', 'AREA', 'BALE', 'BALM',
      'BARE', 'BEAM', 'BEAR', 'BLAME', 'BRAMBLE', 'EARL', 'LABEL', 'LAME',
      'LAMP', 'LAPEL', 'LEAP', 'LLAMA', 'MAPLE', 'MARBLE', 'MARE', 'MEAL',
      'PALE', 'PALER', 'PALM', 'PAPAL', 'PAPER', 'PARABLE', 'PARE', 'PARER',
      'PEAL', 'PEAR', 'PEARL', 'PLEA', 'PRAM', 'PREAMBLE', 'RAMBLE', 'RAMP',
      'RARER', 'REAL', 'REALM', 'REAM', 'REAP', 'REARM', 'REBAR',
    ],
    pangrams: ['PREAMBLE'],
  },
  {
    id: 'wn-18',
    center: 'I',
    outer: ['C', 'E', 'N', 'R', 'S', 'T'],
    words: [
      'CISTERN', 'CISTERNS', 'CITE', 'CITES', 'CRIES', 'INERT', 'INNER', 'INSECT',
      'INSERT', 'INTER', 'IRIS', 'NICE', 'NICER', 'NIECE', 'NINE', 'RECITES',
      'RESIN', 'RICE', 'RINSE', 'RISE', 'RISEN', 'RISER', 'RITE', 'RITES',
      'SINCE', 'SIRE', 'SIREN', 'SITE', 'SITES', 'STEIN', 'STINT', 'STIR',
      'TIER', 'TIERS', 'TIES', 'TINE', 'TINES', 'TIRE', 'TIRES', 'TRICE',
      'TRIES', 'TRITE',
    ],
    pangrams: ['CISTERN', 'CISTERNS'],
  },
  {
    id: 'wn-19',
    center: 'A',
    outer: ['E', 'K', 'P', 'R', 'S', 'T'],
    words: [
      'APART', 'APES', 'AREA', 'ARTS', 'ASSET', 'EASE', 'EAST', 'EATER',
      'EATS', 'ERASE', 'KART', 'PAPER', 'PARE', 'PARER', 'PARK', 'PARKA',
      'PARKS', 'PARSE', 'PART', 'PARTAKE', 'PARTAKES', 'PARTS', 'PAST', 'PASTA',
      'PASTE', 'PATE', 'PEAK', 'PEAKS', 'PEAR', 'PEARS', 'PEAS', 'PEAT',
      'RAKE', 'RAKES', 'RAPT', 'RARER', 'RATE', 'RATES', 'REAP', 'REAPS',
      'SAKE', 'SATE', 'SEAR', 'SEAT', 'SKATE', 'SPARE', 'SPARK', 'SPAT',
      'SPEAK', 'SPEAR', 'STAKE', 'STAR', 'STARE', 'STARK', 'START', 'STATE',
      'STEAK', 'STRAP', 'STREAK', 'TAKE', 'TAKER', 'TAKES', 'TAPE', 'TAPER',
      'TAPES', 'TARE', 'TARP', 'TASK', 'TASTE', 'TEAK', 'TEAR', 'TEARS',
      'TEASE', 'TERRA', 'TRAP', 'TRAPS', 'TREAT',
    ],
    pangrams: ['PARTAKES'],
  },
  {
    id: 'wn-20',
    center: 'O',
    outer: ['I', 'M', 'N', 'R', 'S', 'T'],
    words: [
      'INTO', 'INTRO', 'IRON', 'IRONS', 'MINOR', 'MINORS', 'MOIST', 'MONITOR',
      'MONITORS', 'MORN', 'MORON', 'MOST', 'MOTION', 'MOTIONS', 'MOTOR', 'MOTTO',
      'NOIR', 'NORM', 'NORMS', 'OMIT', 'OMITS', 'ONION', 'ONTO', 'RIOT',
      'RIOTS', 'ROOM', 'ROOMS', 'ROOST', 'ROOT', 'ROOTS', 'ROTOR', 'ROTS',
      'SNORT', 'SOON', 'SOOT', 'SORT', 'SORTS', 'STORM', 'STORMS', 'TOON',
      'TORN', 'TORSO', 'TORT', 'TRIO', 'TRIOS',
    ],
    pangrams: ['MONITORS'],
  },
  {
    id: 'wn-21',
    center: 'E',
    outer: ['A', 'C', 'H', 'R', 'S', 'T'],
    words: [
      'ACHE', 'ACHES', 'ACRE', 'ACRES', 'AREA', 'ASSET', 'CACHE', 'CARE',
      'CARES', 'CASE', 'CATER', 'CATERS', 'CHARTER', 'CHARTERS', 'CHASE', 'CHEAT',
      'CHEER', 'CHESS', 'CHEST', 'CRATE', 'CRATES', 'CREATES', 'CREST', 'EACH',
      'EARS', 'EARTH', 'EASE', 'EAST', 'EATER', 'EATS', 'ERASE', 'ERECT',
      'ETCH', 'ETHER', 'HARE', 'HARES', 'HASTE', 'HATE', 'HATER', 'HATES',
      'HEAR', 'HEARS', 'HEART', 'HEAT', 'HEATH', 'HEATS', 'HERE', 'RACE',
      'RACER', 'RACES', 'RARER', 'RATE', 'RATES', 'REACH', 'REACT', 'REAR',
      'RESET', 'REST', 'RETCH', 'SATE', 'SCARE', 'SCREE', 'SEAR', 'SEAT',
      'SHARE', 'SHEAR', 'SHEER', 'SHEET', 'STARE', 'STATE', 'STEER', 'TARE',
      'TASTE', 'TEACH', 'TEAR', 'TEARS', 'TEASE', 'TEETH', 'TERRA', 'TERSE',
      'THERE', 'THESE', 'THETA', 'THREE', 'TRACE', 'TREAT', 'TREE',
    ],
    pangrams: ['CHARTERS'],
  },
  {
    id: 'wn-22',
    center: 'A',
    outer: ['D', 'E', 'G', 'N', 'R', 'S'],
    words: [
      'AGED', 'AGES', 'AGREE', 'ANGER', 'AREA', 'AREAS', 'ARENA', 'DANGER',
      'DANGERS', 'DARE', 'DARED', 'DARES', 'DARN', 'DEAR', 'DEARS', 'DRAG',
      'DRAGS', 'DREAD', 'EAGER', 'EARN', 'EARNS', 'EARS', 'EASE', 'ERASE',
      'GANDER', 'GANDERS', 'GANG', 'GARDEN', 'GARDENS', 'GEAR', 'GEARS', 'GRAD',
      'GRADE', 'GRADED', 'GRADES', 'GRAN', 'GRAND', 'GRANDE', 'GRASS', 'NEAR',
      'NEARS', 'RADAR', 'RAGE', 'RAGED', 'RAGES', 'RAND', 'RANG', 'RANGE',
      'RANGED', 'RANGES', 'RARER', 'READ', 'READS', 'SAGA', 'SAGE', 'SAND',
      'SANE', 'SANER', 'SANG', 'SEAR', 'SEDAN', 'SNAG', 'SNARE',
    ],
    pangrams: ['DANGERS', 'GANDERS', 'GARDENS'],
  },
  {
    id: 'wn-23',
    center: 'I',
    outer: ['A', 'L', 'N', 'P', 'S', 'T'],
    words: [
      'ANTI', 'ILLS', 'LINT', 'LIST', 'LISTS', 'NAIL', 'NAILS', 'NIPS',
      'PAIL', 'PAILS', 'PAIN', 'PAINS', 'PAINT', 'PAINTS', 'PINT', 'PINTS',
      'PITA', 'PLAIN', 'PLAINT', 'PLAINTS', 'PLAIT', 'PLIANT', 'SAINT', 'SATIN',
      'SILT', 'SINS', 'SITS', 'SLAIN', 'SLIP', 'SLIPS', 'SLIT', 'SLITS',
      'SNAIL', 'SNIP', 'SPILL', 'SPILT', 'SPIN', 'SPINS', 'SPIT', 'SPITAL',
      'SPITS', 'SPLIT', 'STAIN', 'STAINS', 'STILL', 'STILT', 'STINT', 'TAIL',
      'TAILS', 'TAINT', 'TILL', 'TILT', 'TILTS', 'TINS', 'TIPS', 'TITAN',
    ],
    pangrams: ['PLAINTS'],
  },
  {
    id: 'wn-24',
    center: 'O',
    outer: ['G', 'H', 'R', 'S', 'T', 'W'],
    words: [
      'GHOST', 'GOSH', 'GOTH', 'GROSS', 'GROW', 'GROWS', 'GROWTH', 'GROWTHS',
      'HOGS', 'HOST', 'HOTS', 'HOWS', 'ROOST', 'ROTOR', 'ROTS', 'ROWS',
      'SHOOT', 'SHORT', 'SHORTS', 'SHOT', 'SHOW', 'SOOTH', 'SORT', 'SOWS',
      'STOW', 'SWOT', 'THROW', 'THROWS', 'TOGS', 'TOOTH', 'TORSO', 'TORT',
      'TOWS', 'TROT', 'TROTS', 'WORST', 'WORTH', 'WORTHS', 'WROTH',
    ],
    pangrams: ['GROWTHS'],
  },
  {
    id: 'wn-25',
    center: 'E',
    outer: ['A', 'L', 'N', 'R', 'S', 'T'],
    words: [
      'ALERT', 'ALES', 'ALTER', 'ANTE', 'ANTLER', 'AREA', 'ARENA', 'ASSET',
      'EARL', 'EARN', 'EARNEST', 'EARS', 'EASE', 'EASEL', 'EAST', 'EASTERN',
      'EATEN', 'EATER', 'EATS', 'ELSE', 'ENTER', 'ERASE', 'LANE', 'LANTERN',
      'LANTERNS', 'LATE', 'LATER', 'LATTE', 'LEAN', 'LEANT', 'LEARN', 'LEASE',
      'LEAST', 'LENS', 'LENT', 'LESS', 'LEST', 'LETS', 'NEAR', 'NEAT',
      'NEST', 'RARER', 'RATE', 'REAL', 'REAR', 'REEL', 'RENAL', 'RENT',
      'RENTAL', 'RESET', 'REST', 'SALE', 'SANE', 'SANER', 'SATE', 'SEAL',
      'SEAR', 'SEAT', 'SENSE', 'SENT', 'SLATE', 'SLEET', 'SNARE', 'SNEER',
      'STALE', 'STARE', 'STATE', 'STEAL', 'STEEL', 'STEER', 'STERN', 'STERNAL',
      'TALE', 'TARE', 'TASTE', 'TEAL', 'TEAR', 'TEASE', 'TEEN', 'TELL',
      'TENET', 'TENS', 'TENSE', 'TENT', 'TERN', 'TERRA', 'TERSE', 'TREAT',
      'TREE',
    ],
    pangrams: ['LANTERNS', 'STERNAL'],
  },
  {
    id: 'wn-26',
    center: 'A',
    outer: ['E', 'L', 'N', 'P', 'S', 'T'],
    words: [
      'ALES', 'ANTS', 'APES', 'APPLE', 'ASSET', 'ATLAS', 'EASE', 'EASEL',
      'EAST', 'EATEN', 'EATS', 'LANE', 'LANES', 'LAPEL', 'LAPS', 'LAPSE',
      'LAST', 'LATE', 'LATTE', 'LEAN', 'LEANS', 'LEANT', 'LEAP', 'LEAPS',
      'LEAPT', 'LEASE', 'LEAST', 'NAPE', 'NASAL', 'NATAL', 'NEAT', 'PALE',
      'PALES', 'PANE', 'PANEL', 'PANELS', 'PANS', 'PANT', 'PANTS', 'PAPAL',
      'PAST', 'PASTA', 'PASTE', 'PEAL', 'PEAS', 'PEAT', 'PENAL', 'PETAL',
      'PLAN', 'PLANE', 'PLANES', 'PLANET', 'PLANETS', 'PLANS', 'PLANT', 'PLANTS',
      'PLATE', 'PLATES', 'PLEA', 'PLEAS', 'PLEASANT', 'PLEAT', 'SALE', 'SALSA',
      'SALT', 'SANE', 'SATE', 'SEAL', 'SEAT', 'SLANT', 'SLAP', 'SLAT',
      'SLATE', 'SNAP', 'SPAN', 'SPAT', 'SPLAT', 'STALE', 'STALL', 'STATE',
      'STEAL', 'TALE', 'TALES', 'TAPE', 'TAPES', 'TASTE', 'TEAL', 'TEAS',
      'TEASE',
    ],
    pangrams: ['PLANETS', 'PLEASANT'],
  },
  {
    id: 'wn-27',
    center: 'O',
    outer: ['A', 'B', 'C', 'L', 'N', 'Y'],
    words: [
      'ANON', 'BACON', 'BALCONY', 'BONY', 'BOON', 'COAL', 'COCOA', 'COLA',
      'COLON', 'COLONY', 'CONY', 'COOL', 'LOAN', 'LOBBY', 'LOCAL', 'LOCO',
      'LOON', 'LOONY', 'LOYAL', 'NOBLY', 'NYLON', 'ONLY', 'YOYO',
    ],
    pangrams: ['BALCONY'],
  },
  {
    id: 'wn-28',
    center: 'L',
    outer: ['A', 'C', 'R', 'S', 'T', 'Y'],
    words: [
      'ALLY', 'ATLAS', 'CALL', 'CALLS', 'CLASS', 'CLAY', 'CLAYS', 'CRYSTAL',
      'LACY', 'LAST', 'LAYS', 'RALLY', 'SALLY', 'SALSA', 'SALT', 'SALTS',
      'SALTY', 'SCALY', 'SLAT', 'SLAY', 'SLYLY', 'STALL', 'TALL', 'TALLY',
    ],
    pangrams: ['CRYSTAL'],
  },
  {
    id: 'wn-29',
    center: 'O',
    outer: ['D', 'H', 'I', 'L', 'N', 'P'],
    words: [
      'DOLL', 'DOLLOP', 'DOLPHIN', 'HIPPO', 'HOLD', 'HOOD', 'HOOP', 'IDOL',
      'LION', 'LOIN', 'LOOP', 'NOON', 'ONION', 'OPINION', 'PLOD', 'POND',
      'POOL',
    ],
    pangrams: ['DOLPHIN'],
  },
  {
    id: 'wn-30',
    center: 'I',
    outer: ['A', 'C', 'N', 'P', 'S', 'T'],
    words: [
      'ANTI', 'ATTIC', 'CAPTAIN', 'CAPTAINS', 'CATNIP', 'CATNIPS', 'INCA', 'NIPS',
      'PAIN', 'PAINS', 'PAINT', 'PAINTS', 'PANIC', 'PANICS', 'PATINA', 'PICNIC',
      'PINS', 'PINT', 'PINTS', 'PITA', 'PITS', 'SAINT', 'SAINTS', 'SATIN',
      'SINS', 'SITS', 'SNIP', 'SPIN', 'SPINS', 'SPIT', 'SPITS', 'STAIN',
      'STAINS', 'STINT', 'TACIT', 'TAINT', 'TINS', 'TIPS', 'TITAN', 'TITANS',
    ],
    pangrams: ['CAPTAINS', 'CATNIPS'],
  },
  {
    id: 'wn-31',
    center: 'E',
    outer: ['C', 'D', 'I', 'L', 'N', 'S'],
    words: [
      'CELL', 'CELLS', 'DENSE', 'DINE', 'DINED', 'DINES', 'EELS', 'ELSE',
      'ENDED', 'ENDS', 'ICES', 'IDLE', 'IDLED', 'ISLE', 'ISLES', 'LEND',
      'LENDS', 'LENS', 'LESS', 'LICE', 'LICENSE', 'LICENSED', 'LIEN', 'LIENS',
      'LIES', 'LINE', 'LINED', 'LINEN', 'LINES', 'NEED', 'NEEDS', 'NICE',
      'NIECE', 'NINE', 'SCENE', 'SEED', 'SEEN', 'SELL', 'SELLS', 'SEND',
      'SENDS', 'SENSE', 'SIDE', 'SIDED', 'SILENCE', 'SILENCED', 'SINCE', 'SINE',
      'SLED', 'SLICE', 'SLICED', 'SLICES', 'SLIDE', 'SNIDE',
    ],
    pangrams: ['LICENSED', 'SILENCED'],
  },
  {
    id: 'wn-32',
    center: 'O',
    outer: ['C', 'F', 'M', 'R', 'S', 'T'],
    words: [
      'COMFORT', 'COMFORTS', 'COOT', 'CORM', 'COST', 'COTS', 'CROSS', 'FOOT',
      'FORM', 'FORMS', 'FORT', 'FORTS', 'FROM', 'FROST', 'MOOT', 'MOST',
      'MOTOR', 'MOTORS', 'MOTTO', 'ROOF', 'ROOM', 'ROOST', 'ROOT', 'ROTOR',
      'ROTS', 'SCOFF', 'SOFT', 'SOOT', 'SORT', 'STORM', 'STORMS', 'TOOT',
      'TORSO', 'TORT',
    ],
    pangrams: ['COMFORTS'],
  },
];

// Clean each puzzle strictly against its allowed 7 letters & minimum length 4
function sanitizePuzzle(p: WordNestPuzzle): WordNestPuzzle {
  const allowed = new Set([p.center, ...p.outer].map((ch) => ch.toUpperCase()));
  const center = p.center.toUpperCase();
  const validWords = Array.from(
    new Set(
      p.words
        .map((w) => w.toUpperCase())
        .filter(
          (w) =>
            w.length >= 4 &&
            w.includes(center) &&
            [...w].every((ch) => allowed.has(ch))
        )
    )
  ).sort();
  const pangrams = validWords.filter((w) =>
    [...allowed].every((ch) => w.includes(ch))
  );
  return {
    ...p,
    center,
    outer: p.outer.map((c) => c.toUpperCase()) as WordNestPuzzle['outer'],
    words: validWords,
    pangrams,
  };
}

export const CLEAN_WORD_NEST_PUZZLES: WordNestPuzzle[] = WORD_NEST_PUZZLES.map(sanitizePuzzle);

export function getDailyWordNestPuzzle(dateKey: string): WordNestPuzzle {
  const day = daysSinceEpoch(dateKey);
  const len = CLEAN_WORD_NEST_PUZZLES.length;
  const idx = ((day % len) + len) % len;
  return CLEAN_WORD_NEST_PUZZLES[idx];
}

export function getPracticeWordNestPuzzle(excludeId?: string): WordNestPuzzle {
  const pool = excludeId
    ? CLEAN_WORD_NEST_PUZZLES.filter((p) => p.id !== excludeId)
    : CLEAN_WORD_NEST_PUZZLES;
  return pool[Math.floor(Math.random() * pool.length)] ?? CLEAN_WORD_NEST_PUZZLES[0];
}

export function isWordNestPangram(puzzle: WordNestPuzzle, word: string): boolean {
  const upper = word.toUpperCase();
  const allowed = [puzzle.center, ...puzzle.outer];
  return allowed.every((ch) => upper.includes(ch));
}

export function scoreWordNestWord(puzzle: WordNestPuzzle, word: string): number {
  const upper = word.toUpperCase();
  if (upper.length < 4) return 0;
  const base = upper.length === 4 ? 1 : upper.length;
  return base + (isWordNestPangram(puzzle, upper) ? 7 : 0);
}

export function getWordNestMaxScore(puzzle: WordNestPuzzle): number {
  return puzzle.words.reduce((sum, w) => sum + scoreWordNestWord(puzzle, w), 0);
}

export function getWordNestRank(score: number, maxScore: number): string {
  if (maxScore <= 0) return 'Seedling';
  const pct = score / maxScore;
  if (pct >= 0.85) return 'Queen Bee';
  if (pct >= 0.6) return 'Golden Hive';
  if (pct >= 0.35) return 'Bloom';
  if (pct >= 0.15) return 'Sprout';
  return 'Seedling';
}

export function validateWordNestGuess(
  puzzle: WordNestPuzzle,
  rawGuess: string,
  foundWords: string[]
): { ok: true; word: string; points: number; isPangram: boolean } | { ok: false; reason: string } {
  const word = rawGuess.trim().toUpperCase();
  if (word.length < 4) return { ok: false, reason: 'Too short (min 4 letters)' };
  const allowed = new Set([puzzle.center, ...puzzle.outer]);
  if (![...word].every((ch) => allowed.has(ch))) {
    return { ok: false, reason: 'Use only hive letters' };
  }
  if (!word.includes(puzzle.center)) {
    return { ok: false, reason: `Missing center letter ${puzzle.center}` };
  }
  if (foundWords.includes(word)) {
    return { ok: false, reason: 'Already found' };
  }
  if (!puzzle.words.includes(word)) {
    return { ok: false, reason: 'Not in word list' };
  }
  const isPangram = isWordNestPangram(puzzle, word);
  return {
    ok: true,
    word,
    points: scoreWordNestWord(puzzle, word),
    isPangram,
  };
}

export interface WordNestPrefixHint {
  prefix: string;
  remaining: number;
  total: number;
}

/** Returns remaining/total word counts grouped by 2-letter starting prefix. */
export function getTwoLetterHints(
  puzzle: WordNestPuzzle,
  foundWords: string[]
): WordNestPrefixHint[] {
  const foundSet = new Set(foundWords.map((w) => w.toUpperCase()));
  const map = new Map<string, { remaining: number; total: number }>();
  for (const w of puzzle.words) {
    const prefix = w.slice(0, 2).toUpperCase();
    const cur = map.get(prefix) ?? { remaining: 0, total: 0 };
    cur.total += 1;
    if (!foundSet.has(w.toUpperCase())) cur.remaining += 1;
    map.set(prefix, cur);
  }
  return Array.from(map.entries())
    .map(([prefix, counts]) => ({ prefix, ...counts }))
    .sort((a, b) => a.prefix.localeCompare(b.prefix));
}
