// Built-in picture dictionary: common early-learner words mapped to emoji.
// Used so a word list works instantly without uploading any images.
const EMOJI: Record<string, string> = {
  // fruits & food
  apple: '🍎', banana: '🍌', grape: '🍇', grapes: '🍇', orange: '🍊', lemon: '🍋',
  strawberry: '🍓', watermelon: '🍉', peach: '🍑', pear: '🍐', cherry: '🍒',
  pineapple: '🍍', mango: '🥭', kiwi: '🥝', melon: '🍈', coconut: '🥥', tomato: '🍅',
  carrot: '🥕', corn: '🌽', potato: '🥔', onion: '🧅', mushroom: '🍄', broccoli: '🥦',
  cucumber: '🥒', pepper: '🫑', garlic: '🧄', bread: '🍞', cheese: '🧀', egg: '🥚',
  milk: '🥛', juice: '🧃', water: '💧', rice: '🍚', cake: '🍰', cookie: '🍪',
  candy: '🍬', chocolate: '🍫', 'ice cream': '🍦', icecream: '🍦', pizza: '🍕',
  hamburger: '🍔', burger: '🍔', sandwich: '🥪', noodle: '🍜', noodles: '🍜',
  soup: '🍲', honey: '🍯', donut: '🍩', doughnut: '🍩', popcorn: '🍿', pie: '🥧',
  tea: '🍵', coffee: '☕', salad: '🥗', meat: '🍖', fish: '🐟', chicken: '🐔',
  // animals
  cat: '🐱', dog: '🐶', puppy: '🐶', kitten: '🐱', mouse: '🐭', rabbit: '🐰', bunny: '🐰',
  bear: '🐻', panda: '🐼', lion: '🦁', tiger: '🐯', cow: '🐮', pig: '🐷', frog: '🐸',
  monkey: '🐵', horse: '🐴', zebra: '🦓', giraffe: '🦒', elephant: '🐘', camel: '🐫',
  sheep: '🐑', goat: '🐐', duck: '🦆', bird: '🐦', owl: '🦉', penguin: '🐧', eagle: '🦅',
  fox: '🦊', wolf: '🐺', koala: '🐨', snake: '🐍', turtle: '🐢', crocodile: '🐊',
  whale: '🐳', dolphin: '🐬', shark: '🦈', octopus: '🐙', crab: '🦀', shrimp: '🦐',
  bee: '🐝', butterfly: '🦋', ant: '🐜', spider: '🕷️', snail: '🐌', ladybug: '🐞',
  dinosaur: '🦖', dragon: '🐉', unicorn: '🦄', hen: '🐔', chick: '🐤', bat: '🦇',
  hippo: '🦛', rhino: '🦏', deer: '🦌', squirrel: '🐿️', hedgehog: '🦔', kangaroo: '🦘',
  parrot: '🦜', swan: '🦢', flamingo: '🦩', seal: '🦭', worm: '🪱', jellyfish: '🪼',
  // nature & weather
  sun: '☀️', moon: '🌙', star: '⭐', cloud: '☁️', rain: '🌧️', snow: '❄️', snowman: '⛄',
  rainbow: '🌈', tree: '🌳', flower: '🌸', rose: '🌹', leaf: '🍃', grass: '🌱',
  mountain: '⛰️', sea: '🌊', ocean: '🌊', wave: '🌊', fire: '🔥', wind: '🌬️',
  earth: '🌍', volcano: '🌋', umbrella: '☂️', cactus: '🌵', sunflower: '🌻', tulip: '🌷',
  lightning: '⚡', island: '🏝️',
  // home & things
  house: '🏠', home: '🏠', door: '🚪', window: '🪟', bed: '🛏️', chair: '🪑',
  table: '🍽️', lamp: '💡', clock: '⏰', key: '🔑', book: '📖', pencil: '✏️', pen: '🖊️',
  crayon: '🖍️', bag: '🎒', backpack: '🎒', scissors: '✂️', phone: '📱', computer: '💻',
  tv: '📺', television: '📺', camera: '📷', cup: '🥤', spoon: '🥄', fork: '🍴', knife: '🔪',
  plate: '🍽️', bottle: '🍼', box: '📦', gift: '🎁', present: '🎁', balloon: '🎈',
  ball: '⚽', kite: '🪁', doll: '🪆', teddy: '🧸', toy: '🧸', robot: '🤖', drum: '🥁',
  guitar: '🎸', piano: '🎹', trumpet: '🎺', violin: '🎻', bell: '🔔', candle: '🕯️',
  brush: '🖌️', toothbrush: '🪥', soap: '🧼', towel: '🧻', mirror: '🪞', basket: '🧺',
  map: '🗺️', letter: '✉️', heart: '❤️', crown: '👑', ring: '💍', puzzle: '🧩',
  // clothes
  hat: '👒', cap: '🧢', shirt: '👕', 't-shirt': '👕', tshirt: '👕', pants: '👖',
  jeans: '👖', dress: '👗', shoe: '👟', shoes: '👟', sock: '🧦', socks: '🧦',
  glove: '🧤', gloves: '🧤', scarf: '🧣', coat: '🧥', glasses: '👓', boot: '👢', boots: '👢',
  // vehicles & places
  car: '🚗', bus: '🚌', taxi: '🚕', truck: '🚚', train: '🚆', plane: '✈️',
  airplane: '✈️', ship: '🚢', boat: '⛵', bike: '🚲', bicycle: '🚲', rocket: '🚀',
  helicopter: '🚁', motorcycle: '🏍️', ambulance: '🚑', 'fire truck': '🚒', tractor: '🚜',
  school: '🏫', hospital: '🏥', park: '🏞️', castle: '🏰', tent: '⛺', zoo: '🦁',
  // body & people
  eye: '👁️', eyes: '👀', ear: '👂', nose: '👃', mouth: '👄', hand: '✋', foot: '🦶',
  leg: '🦵', arm: '💪', tooth: '🦷', teeth: '🦷', hair: '💇', face: '🙂', head: '🙆',
  baby: '👶', boy: '👦', girl: '👧', man: '👨', woman: '👩', mom: '👩', mother: '👩',
  dad: '👨', father: '👨', grandma: '👵', grandpa: '👴', family: '👪', friend: '🧑‍🤝‍🧑',
  teacher: '🧑‍🏫', doctor: '🧑‍⚕️', police: '👮', king: '🤴', queen: '👸', princess: '👸',
  prince: '🤴', ghost: '👻', alien: '👽', pirate: '🏴‍☠️', santa: '🎅',
  // feelings & actions
  happy: '😄', sad: '😢', angry: '😠', sleepy: '😴', hungry: '😋', scared: '😱',
  tired: '😫', surprised: '😲', sick: '🤒', love: '❤️', hot: '🥵', cold: '🥶',
  run: '🏃', walk: '🚶', swim: '🏊', jump: '🤸', sleep: '😴', eat: '🍽️', drink: '🥤',
  sing: '🎤', dance: '💃', read: '📖', write: '✍️', draw: '🎨', play: '🎮',
  cry: '😭', laugh: '😂', smile: '😊', clap: '👏', wave_hand: '👋',
  // colors & shapes
  red: '🔴', blue: '🔵', green: '🟢', yellow: '🟡', purple: '🟣', black: '⚫',
  white: '⚪', brown: '🟤', pink: '🩷', circle: '⭕', square: '🟥', triangle: '🔺',
  // numbers
  one: '1️⃣', two: '2️⃣', three: '3️⃣', four: '4️⃣', five: '5️⃣', six: '6️⃣',
  seven: '7️⃣', eight: '8️⃣', nine: '9️⃣', ten: '🔟', zero: '0️⃣',
};

export function findEmoji(word: string): string | undefined {
  const w = word.trim().toLowerCase();
  if (EMOJI[w]) return EMOJI[w];
  // Simple plural fallback: "apples" -> "apple", "boxes" -> "box", "berries" -> "berry"
  if (w.endsWith('ies') && EMOJI[w.slice(0, -3) + 'y']) return EMOJI[w.slice(0, -3) + 'y'];
  if (w.endsWith('es') && EMOJI[w.slice(0, -2)]) return EMOJI[w.slice(0, -2)];
  if (w.endsWith('s') && EMOJI[w.slice(0, -1)]) return EMOJI[w.slice(0, -1)];
  return undefined;
}
