/* ================= category themes =================
 * Name-based taxonomy for the Catedrop catalog. A category may have multiple themes.
 * This is metadata only; it does not affect level rules or solver behavior.
 */
const CATEGORY_THEME_RULES=[
  {id:'profession',name:'Nghề nghiệp',re:/\b(doctors?|nurses?|teachers?|students?|bakers?|chefs?|cooks?|carpenters?|electricians?|farmers?|fishers?|fisherman|sailors?|pilots?|police|cops?|soldiers?|warrior|wizard|witch|artist|painter|sculptor|musician|singer|violinist|guitarist|driver|waiters?|waitresses?|barbers?|tailors?|miners?|workers?|engineers?|architects?|lawyers?|judges?|firefighters?|mechanics?|guards?|detectives?|agents?|astronauts?|beekeepers?|blacksmiths?|merchants?|kings?|queens?|princes?s?|jesters?|pirates?|samurais?|vikings?|athletes?|coaches?|photographers?|reporters?|librarians?|scientists?|chemists?|sheriffs?|thieves?|assassins?|spotboys?)\b/i},
  {id:'sea',name:'Biển cả',re:/\b(sea|ocean|fish|fishes|whale|shark|dolphin|seahorse|shell|seashell|starfish|jellyfish|octopus|crab|lobster|urchin|coral|sailor|sailing|boat|boats|ship|ships|submarine|underwater|aquatic|seabed|anchor|mermaid)\b/i},
  {id:'vehicle',name:'Xe cộ',re:/\b(car|cars|truck|trucks|vehicle|vehicles|bus|bicycle|bicycles|bike|motorcycle|motorbike|scooter|train|trains|tram|tractor|van|ambulance|airplane|airplanes|airport|rocket|rockets|ufo|space ship|spaceship|ship|ships|boat|boats|submarine|wheel|wheels|tire|tires|transport|traffic)\b/i},
  {id:'school',name:'Trường học',re:/\b(school|student|students|teacher|teachers|book|books|pen|pens|pencil|pencils|notebook|notebooks|backpack|classroom|chalk|blackboard|library|education|college|university|stationery|writing|written works)\b/i},
  {id:'food',name:'Đồ ăn',re:/\b(food|fruit|fruits|vegetable|vegetables|cake|cakes|cupcake|cupcakes|burger|burgers|pizza|sushi|snack|snacks|candy|candies|chocolate|bread|bakery|baking|cheese|ice cream|icecreams|coffee|tea|teapots|salad|sauce|sauces|meat|beef|fish|seafood|waffles|sweet|spicy|breakfast|kitchen|cooking|chef|baker)\b/i},
  {id:'animal',name:'Động vật',re:/\b(animal|animals|cat|cats|dog|dogs|puppy|puppies|elephant|elephants|bird|birds|fish|fishes|whale|whales|shark|sharks|duck|ducks|horse|horses|cow|cows|pig|pigs|sheep|goat|goats|chicken|chickens|rabbit|rabbits|bear|bears|lion|lions|tiger|tigers|monkey|monkeys|frog|frogs|snake|snakes|insect|insects|bee|bees|butterfl|spider|spiders|snail|snails|penguin|penguins|dinosaur|dinosaurs|wolf|wolves|unicorn|unicorns|dragon|dragons|bird|birds|amphibian|reptile|mammal|wild|farm|zoo|zookeeper|pet|pets|kitten|kittens|puppy|puppies)\b/i},
  {id:'nature',name:'Thiên nhiên',re:/\b(flower|flowers|tree|trees|plant|plants|garden|gardening|forest|jungle|leaf|leaves|grass|mushroom|mushrooms|sun|sunset|moon|storm|thunder|rain|snow|snowflake|winter|summer|autumn|spring|season|weather|mountain|volcano|river|lake|water|wind|cloud|nature|garden)\b/i},
  {id:'space',name:'Vũ trụ',re:/\b(space|astronaut|astronauts|planet|planets|rocket|rockets|ufo|ufos|alien|aliens|galaxy|cosmic|star|stars|moon|orbit|spacecraft|space ship|space ships)\b/i},
  {id:'sport',name:'Thể thao',re:/\b(sport|sports|athlete|athletes|football|soccer|basketball|baseball|tennis|golf|volleyball|skating|skiing|swimming|boxing|wrestler|wrestlers|archery|shooting|racing|skateboard|skateboards|billiard|billiards|yoga|gym|fitness|champion|stadium|ball|balls)\b/i},
  {id:'home',name:'Nhà cửa',re:/\b(home|house|room|bath|bathroom|bed|beds|bedroom|kitchen|furniture|sofa|chair|table|cabinet|door|window|lamp|light|cleaning|tools|tool|utensil|utensils|appliance|sink|towel|towels|blanket|pillow|storage|shelf|shelves)\b/i},
  {id:'fashion',name:'Thời trang',re:/\b(shoe|shoes|sneaker|sneakers|boot|boots|hat|hats|cap|caps|glasses|sunglasses|dress|dresses|clothes|clothing|fashion|bag|bags|handbag|handbags|jacket|jackets|scarf|scarves|tie|ties|bowtie|belt|belts|hair|hairstyle|haircut|jewelry|jewellery|necklace|necklaces|earring|earrings|bracelet|bracelets|ring|rings|makeup|manicure|lipstick|mask|masks)\b/i},
  {id:'fantasy',name:'Fantasy',re:/\b(wizard|wizards|witch|witches|magic|magical|dragon|dragons|unicorn|unicorns|fairy|fairies|angel|angels|vampire|vampires|zombie|zombies|skeleton|skeletons|monster|monsters|demon|demons|goblin|goblins|knight|knights|castle|castles|myth|mythical|fantasy|spell|spellbook|potion|potions)\b/i},
  {id:'art',name:'Nghệ thuật',re:/\b(art|artist|artists|paint|painting|painter|sculpture|sculptor|music|musician|musicians|singer|singers|guitar|guitarist|violin|violinist|instrument|instruments|dance|dancer|theatre|theater|circus|photographer|camera|film|movie|tattoo|craft|origami|knitting|sewing|tailor)\b/i},
  {id:'science',name:'Khoa học',re:/\b(science|scientist|chemist|chemists|chemical|laboratory|lab|engineer|engineering|electrician|electricians|battery|batteries|robot|robots|technology|computer|laptop|phone|atom|biohazard|virus|viruses|medical|anatomical|tool|tools|mechanic|mechanics)\b/i},
  {id:'travel',name:'Du lịch',re:/\b(travel|airport|airports|beach|camp|camping|hotel|hotels|city|cities|ancient|egypt|greece|castle|castles|museum|park|parks|stadium|station|street|landmark|map|maps|vacation|holiday|tourist|tourism|island|islands)\b/i},
  {id:'festival',name:'Lễ hội',re:/\b(birthday|christmas|halloween|wedding|weddings|party|parties|carnival|circus|festival|celebration|celebrity|concert|parade|holiday|valentine|easter|new year)\b/i},
  {id:'military',name:'Quân đội',re:/\b(soldier|soldiers|military|army|war|warrior|weapon|weapons|sword|swords|samurai|knight|knights|archer|archers|shield|shields|armor|armored|assassin|police|cop|sheriff|security|guard|secret agent|spy)\b/i},
  {id:'baby',name:'Em bé & Gia đình',re:/\b(baby|babies|child|children|kid|kids|toddler|toddlers|mother|father|parent|family|nursery|baby items|baby products|baby room|babysitter|babysitters|toys|toy)\b/i},
  {id:'people',name:'Con người',re:/\b(people|person|men|women|woman|man|girls?|boys?|characters?|heads?|faces?|hair|haired|beard|bearded|mustache|mustached|blonde|redhead|red hair|blue hair|pink hair|green skin|skin|eyes?|eye|ears?|lips?|body|body parts|elder|elderly|mother|mothers|father|parents?|couple|crowd|emotions?|angry|sad|crying|smiling|sneezing|sleepy|blindfolded|closed eyes|curly|bald|hooded|hatted|ponytail|headband|necktie|uniformed)\b/i},
  {id:'culture',name:'Văn hóa',re:/\b(culture|ancient|egypt|egyptian|greece|greek|roman|rome|japan|japanese|chinese|india|indian|mexico|mexican|italian|latin|nordic|native|tribal|pharaoh|emperor|empress|king|queen|royalty|gods?|myths?|mythology|monk|church|clergy|temple|shrine|colosseum|empire|historical|pilgrim|cowboy|cowgirl|samurai|viking)\b/i},
  {id:'health',name:'Sức khỏe',re:/\b(health|healthy|medical|medicine|doctor|nurse|first aid|patient|pediatric|cough|sneez|injured|injury|organ|organs|circulatory|digestion|microbe|microbes|microorganism|virus|biohazard|hygiene|nail care|nail polish|exercise|exercising|fit people|obese|unhealthy|bandaged)\b/i},
  {id:'weather',name:'Thời tiết',re:/\b(weather|arctic|cold|freezing|heating|cooling|fire|fireplace|rain|rainy|raincoat|snow|snowflake|snowman|storm|thunder|wind|windmill|earthquake|volcano|climate|winter|summer|autumn|spring|ice|igloo|fog|smoke)\b/i},
  {id:'drink',name:'Đồ uống',re:/\b(drink|drinks|coffee|tea|teapot|teapots|juice|water|soda|cocktail|cocktails|beer|wine|bar|cold drinks|hot drinks|coconut drinks|drinks with straw|straws?)\b/i},
  {id:'entertainment',name:'Giải trí',re:/\b(movie|movies|hollywood|film|films|show|shows|live shows|social media|selfie|vlogger|paparazzi|celebrity|celebrities|director|diva|joker|clown|clowns|circus|concert|streamer|streamers|radio|speaker|speakers|microphone|microphones|television|tv|youtube)\b/i},
  {id:'game',name:'Trò chơi',re:/\b(game|games|board games|chess|dice|puzzle|puzzles|tetris|controller|gamer|gamers|arcade|cards?|toy|toys|doll|dolls|puppet|puppets|marionette|marionettes|kite|kites|gumball|gumball machines|roller coaster)\b/i},
  {id:'industry',name:'Công nghiệp',re:/\b(construction|builder|building|factory|warehouse|garage|mechanism|mechanisms|machine|machines|electronics|device|devices|gas|oil|petrol|energy|nuclear|plasma|metal|materials?|hazardous materials|repair|repairers|welders?|gear|relics?|mechanic|mechanics|container|containers|package|packages|delivery|courier|mail|office|staff)\b/i},
  {id:'geography',name:'Địa lý',re:/\b(landscape|landscapes|landform|landforms|continent|continents|earth|underground|mountain|mountains|island|islands|aquapark|aquarium|biome|biomes|arctic|landmark|landmarks|ruin|ruins|tunnel|tunnels|tower|towers|lighthouse|lighthouses|aquatic|marine)\b/i},
  {id:'drink',name:'Đồ uống',re:/\b(drinks?|coffee|tea|juice|coconut|soda|cocktail|beer|wine)\b/i},
  {id:'animal',name:'Động vật',re:/\b(antlered|anthropoid|calf|camel|chihuahua|chipmunk|crustacean|dolphins?|eels?|foal|fossorial|frogfolk|great dane|hamster|hippo|koala|meerkat|otter|panda|poodle|poultry|pufferfish|reptiles?|rodents?|shrew|stingray|tarantula|warthog|fossil|cryptid|centaur|pegasus|bicorn|minotaur|gargoyle|gargoyles)\b/i},
  {id:'food',name:'Đồ ăn',re:/\b(absorbent|bell peppers?|bites?|bitter foods?|condiment|cookie|cookies|dairy|dessert|desserts?|fastfood|foods? with eggs|foods? with holes|groceries|hamburger|noodles?|pasta|popcorn|spices?|spice|sour|taster|tasting|egg|eggs|nuts?|rice|pancake|pancakes|frying pan|frying pans|icecream|ice cream|mukbang|lunch|dinner|meal|restaurant|condiments?)\b/i},
  {id:'profession',name:'Nghề nghiệp',re:/\b(angler|backpacker|bellhop|businesswoman|businesswomen|butcher|cleaner|climber|courier|delivery|driver|drivers|ferryman|fisher|fisherman|florist|florists|gardener|gardeners|government|journalist|mail carrier|photographer|reporter|referee|referees|scout|scouts|stewardess|tailor|waiter|worker|groom|grooms|fisher|fire fighter|firefighter|flag bearer|flag bearers|composer|composers|dancer|dancers|drummer|drummers|diver|divers|fighter|fighters|graduate|graduates|graduate|artisan|artisans|craftsman|craftsmen)\b/i},
  {id:'fashion',name:'Thời trang',re:/\b(apron|bandana|beanie|bow|bows|cardigan|coat|costume|costumes|denim|fabric|fabrics|formal wear|heels?|helmet|helmets?|headband|headbands|poncho|pajamas?|pajama|raincoat|socks?|slippers?|turtleneck|wearable|hair clip|hair clips|gold chain|chain|glam essentials|groom|grooms|bride|brides|wedding|weddings|necktie|neckties|gauntlet|gauntleted|harnessed|harness|bandana)\b/i},
  {id:'art',name:'Nghệ thuật',re:/\b(artifacts?|artisan|balloon|balloons|bouquet|bows?|brushes?|bubble maker|candles?|choir|composers?|crafts?|creative minds|dancers?|dancing|diagrams?|graffiti|guitarists?|hand fans|maracas|mosaic|music|painting|painters?|photography|pottery|singers?|streamers?|theatre|theater|topiary|wreaths?|yarn|embroidery|weaving)\b/i},
  {id:'fantasy',name:'Fantasy',re:/\b(boogeymen|bone crawlers|bone totems|centaurs?|cryptids?|crystal humanoids|dwarf|dwarfs|elves?|fairy|gargoyles?|ghosts?|golem|golems|haunted|minotaur|mystical|mythic|orcs?|reaper|spirit|spirits|talisman|totems?|zodiac|effigies|mummy|mummies|witch|wizards?|evil nun)\b/i},
  {id:'society',name:'Xã hội & Đời sống',re:/\b(banking|courtroom|delinquents?|elections?|government|graduate|graduation|mafia|money|office|prisoner|protester|public transit|shopping|social media|crowd|crowd control|politics|politician|court|law|justice|bank|business|commerce|customer|service)\b/i},
  {id:'abstract',name:'Trừu tượng & Hình khối',re:/\b(black white|block|broken|caution|dark symbols|fragile|frame|gooey|holes?|polka dots|polygons?|round|sharp|soft|stacked|stripes?|transparent|patterned|symbols?|shapes?|abstract|diagrams?|energy|floating)\b/i},
  {id:'sport',name:'Thể thao',re:/\b(anglers?|bikers?|climbers?|cricket|cyclists?|diving|fencing|frisbee|go karting|joggers?|karate|kung fu|polo|roller skates|runners?|scuba|skydiver|skates?|skiing|swimmers?|sumo|surfboard|surfboards|trekking|polo|wrestlers?|stretching|hand stand|handstand)\b/i},
  {id:'sea',name:'Biển cả',re:/\b(anchors?|buoys?|cephalopods?|dolphins?|fishing|lifeboats?|marine|plankton|rays?|seahorses?|seashells?|shellfish|shells?|shipwrecks?|shipwheel|scuba|stingrays?|underwater)\b/i},
  {id:'animal',name:'Động vật',re:/\b(butterflies?|camels?|chipmunks?|cephalopods?|husky|insectivores?|maltese|otters?|piglets?|pigeons?|reindeer|warthogs?|poultry|winged|hippo|foal|maltese|huskies?)\b/i},
  {id:'culture',name:'Văn hóa',re:/\b(air force|emperor|empress|pharaohs?|romans?|roman empire|spartan|stone age|the 1980s|north africa|nordic|navy|military|heraldry|regalia|pilgrims?|sheikh|native|culture)\b/i},
  {id:'profession',name:'Nghề nghiệp',re:/\b(alchemists?|anglers?|cleaners?|climbers?|fire fighters?|firefighters?|fishermen?|florists?|gardeners?|hunters?|magician|magicians|monks?|navigators?|photographers?|record keepers?|scavengers?|scouts?|sheikh|tailoring|thief|thieves|watchmakers?|horologist)\b/i},
  {id:'fashion',name:'Thời trang',re:/\b(beards? with berets|boxer|caped|cloaked|cloaks?|denim|goth|hoodie|hoodies|hooded|mohawk|nail polishes?|pink tops|red hairclip|redheads?|sunglass crew|tattooed|tattoos?|turbaned|veiled|white pigeons|wayfarers?)\b/i},
  {id:'travel',name:'Du lịch',re:/\b(aquaparks?|backpackers?|landscapes?|mansion|metro|navigation|road signs?|rover|lunar rover|lunar rovers?|travel|wayfarers?)\b/i},
  {id:'animal',name:'Động vật',re:/\b(anthropoids?|anthropomorphic|butterfly life cycle|can fly|fossils?|horned|hybrid human|octopuses?|oviparous|paw prints?|piggy backed|spore phyte|sporo phyte|thorns?|two horns|urchins?)\b/i},
  {id:'baby',name:'Em bé & Gia đình',re:/\b(cradle|kindergarten|mother|mothers?|piggy backed|children|kids?)\b/i},
  {id:'profession',name:'Nghề nghiệp',re:/\b(back packer|cowgirls?|cheer leaders?|photo graphers?|recipe creator|tasters?|time management|navigators?|scarecrow|swordsmen?)\b/i},
  {id:'school',name:'Trường học',re:/\b(kindergarten|mathematics|manuscript|reading|reading|time management)\b/i},
  {id:'culture',name:'Văn hóa',re:/\b(churches?|crowns?|emperor|empress|hippie|lunar new year|lunar newyear|musketeer|norigae|retro|superbowl)\b/i},
  {id:'festival',name:'Lễ hội',re:/\b(gifts?|lunar new year|lunar newyear|pumpkin|red carpet|superbowl|crowned|crowns?)\b/i},
  {id:'food',name:'Đồ ăn',re:/\b(drinker|eating|hot chips|jam jars?|recipe creator|spoiled|tasters?|pumpkin|good smell)\b/i},
  {id:'object',name:'Đồ vật',re:/\b(arm floaties|besom|cauldron|cutter|gems?|guns?|hand signs?|headlamp|holding|jam jars?|mannequins?|monoliths?|norigae|road signs?|uniforms?)\b/i},
  {id:'science',name:'Khoa học',re:/\b(echo locators?|microorganisms?|mathematics|time|time management|navigation)\b/i},
  {id:'sport',name:'Thể thao',re:/\b(cheer leaders?|raver|swordsmen?|superbowl|walking|wheeled)\b/i},
  {id:'military',name:'Quân đội',re:/\b(guns?|mobsters?|robbers?|swordsmen?|uniforms?|musketeer)\b/i},
  {id:'entertainment',name:'Giải trí',re:/\b(emoji|raver|red carpet|retro|supearmen|superbowl)\b/i},
  {id:'object',name:'Đồ vật',re:/\b(anchors?|barrels?|bells?|calendar|calendars?|carriage|coffin|curtains?|glass jars?|glassware|headlamp|keychain|lanterns?|marble holder|menu holder|monitors?|mops?|order slip|pauldron|picnic tables?|prayer beads?|rugs?|shipwheel|slides?|smartphone|sleigh|ticket|trash|treasure chests?|vase|vault|watch types?|wicker trays?|windows?|walkie talkies|wishing wells?)\b/i},
  {id:'fantasy',name:'Fantasy',re:/\b(ash creatures?|caryatids?|coffin|cyberpunk|cyborg|dwarf|elves?|golem|goth|magician|mermaids?|mimes?|mutants?|ninja|ninjas?|princesses?|santa|super hero|superheroes|villain|wonders?|mystical|mythic|ritualist|sigil|talismans?)\b/i},
  {id:'nature',name:'Thiên nhiên',re:/\b(bad smell|boiling|dendrophile|fireplaces?|firework|grow|hydro|landscapes?|melting|moons?|nocturnal|sunsets?|windmills?|wonders?|spore|spores?|snowflakes?|snowmen?)\b/i},
  {id:'entertainment',name:'Giải trí',re:/\b(classic radios?|choir|composers?|drummers?|hip hop|listener|marching band|mimes?|percussion|rockstar|sing|singing|speakers?|violinists?)\b/i},
  {id:'game',name:'Trò chơi',re:/\b(dart|darts|game controller|games?|playground|pool floats?|skates?|slides?|swings?|tetris|puzzle piece)\b/i},
  {id:'health',name:'Sức khỏe',re:/\b(coughing|exhausted|first aid|healthy|observation|poisonous|stretching|survival kit|unhealthy|viviparous)\b/i},
  {id:'travel',name:'Du lịch',re:/\b(aquaparks?|backpackers?|landscapes?|mansion|metro|navigation|road signs?|rover|lunar rover|lunar rovers?|travel|wayfarers?)\b/i},
  {id:'animal',name:'Động vật',re:/\b(anthropoids?|anthropomorphic|butterfly life cycle|can fly|fossils?|horned|hybrid human|octopuses?|oviparous|paw prints?|piggy backed|spore phyte|sporo phyte|thorns?|two horns|urchins?)\b/i},
  {id:'baby',name:'Em bé & Gia đình',re:/\b(cradle|kindergarten|mother|mothers?|piggy backed|children|kids?)\b/i},
  {id:'profession',name:'Nghề nghiệp',re:/\b(back packer|cowgirls?|cheer leaders?|photo graphers?|recipe creator|tasters?|time management|navigators?|scarecrow|swordsmen?)\b/i},
  {id:'school',name:'Trường học',re:/\b(kindergarten|mathematics|manuscript|reading|reading|time management)\b/i},
  {id:'culture',name:'Văn hóa',re:/\b(churches?|crowns?|emperor|empress|hippie|lunar new year|lunar newyear|musketeer|norigae|retro|superbowl)\b/i},
  {id:'festival',name:'Lễ hội',re:/\b(gifts?|lunar new year|lunar newyear|pumpkin|red carpet|superbowl|crowned|crowns?)\b/i},
  {id:'food',name:'Đồ ăn',re:/\b(drinker|eating|hot chips|jam jars?|recipe creator|spoiled|tasters?|pumpkin|good smell)\b/i},
  {id:'object',name:'Đồ vật',re:/\b(arm floaties|besom|cauldron|cutter|gems?|guns?|hand signs?|headlamp|holding|jam jars?|mannequins?|monoliths?|norigae|road signs?|uniforms?)\b/i},
  {id:'science',name:'Khoa học',re:/\b(echo locators?|microorganisms?|mathematics|time|time management|navigation)\b/i},
  {id:'sport',name:'Thể thao',re:/\b(cheer leaders?|raver|swordsmen?|superbowl|walking|wheeled)\b/i},
  {id:'military',name:'Quân đội',re:/\b(guns?|mobsters?|robbers?|swordsmen?|uniforms?|musketeer)\b/i},
  {id:'entertainment',name:'Giải trí',re:/\b(emoji|raver|red carpet|retro|supearmen|superbowl)\b/i},
  {id:'object',name:'Đồ vật',re:/\b(items?|objects?|things?|boxes?|bottle|bottles|basket|baskets|bucket|buckets|book|books|clock|clocks|camera|cameras|key|keys|lock|locks|mirror|mirrors|phone|phones|computer|computers|lamp|lamps|umbrella|umbrellas|pencil|pencils|card|cards|jewelry|jewellery)\b/i}
];
function inferCategoryThemes(name){
  const text=String(name||'').toLowerCase().replace(/[_-]+/g,' ');
  const hits=CATEGORY_THEME_RULES.filter(r=>r.re.test(text)).map(r=>r.id);
  return hits.length?hits:['other'];
}
function categoryThemeNames(name){
  const ids=inferCategoryThemes(name),all=[...CATEGORY_THEME_RULES,{id:'other',name:'Khác'}];
  return ids.map(id=>(all.find(x=>x.id===id)||{}).name||id);
}
function categoriesByTheme(theme){
  return (typeof CATALOG==='undefined'?[]:CATALOG).filter(c=>inferCategoryThemes(c[1]).includes(theme));
}
const CATEGORY_THEMES=typeof CATALOG==='undefined'?{}:Object.fromEntries(CATALOG.map(c=>['c'+c[0],inferCategoryThemes(c[1])]));

/* Hierarchical themes used by the category pickers. Parent theme is broad;
 * child theme narrows it without changing the flat CATEGORY_THEMES API. */
const CATEGORY_THEME_GROUPS=[
  {id:'profession',name:'Nghề nghiệp',children:[
    {id:'profession_food',name:'Ẩm thực & Dịch vụ',re:/\b(baker|bakers|chef|chefs|cook|cooks|waiter|waitress|restaurant|bartender|taster|tasters|florist|florists)\b/i},
    {id:'profession_technical',name:'Kỹ thuật & Xây dựng',re:/\b(electrician|electricians|engineer|engineers|carpenter|carpenters|mechanic|mechanics|construction|builder|builders|repair|repairers|welder|welders|architect|architects|scientist|scientists|chemist|chemists)\b/i},
    {id:'profession_education',name:'Giáo dục & Văn phòng',re:/\b(teacher|teachers|student|students|librarian|librarians|school|kindergarten|graduate|graduates|office|journalist|reporter)\b/i},
    {id:'profession_medical',name:'Y tế & Chăm sóc',re:/\b(doctor|doctors|nurse|nurses|pediatric|patient|medical|first aid|babysitter|babysitters)\b/i},
    {id:'profession_transport',name:'Giao thông & Du lịch',re:/\b(driver|drivers|pilot|pilots|sailor|sailors|ferryman|courier|delivery|backpacker|navigator|navigation|stewardess)\b/i},
    {id:'profession_art',name:'Nghệ thuật & Truyền thông',re:/\b(artist|artists|painter|painters|musician|musicians|singer|singers|guitarist|guitarists|violinist|violinists|photographer|photographers|actor|director|composer|composers|dancer|dancers)\b/i},
    {id:'profession_military',name:'Quân đội & Bảo vệ',re:/\b(soldier|soldiers|police|cop|sheriff|guard|security|spy|agent|assassin|samurai|ninja|warrior|fighter|fighters)\b/i},
    {id:'profession_nature',name:'Nông nghiệp & Thiên nhiên',re:/\b(farmer|farmers|gardener|gardeners|beekeeper|beekeepers|fisher|fisherman|fishermen|hunter|hunters|scout|scouts|florist)\b/i},
    {id:'profession_other',name:'Khác',re:/\b(king|queen|prince|princess|merchant|merchants|tailor|tailors|barber|barbers|thief|thieves|pirate|pirates|viking|vikings|wizard|witch|magician)\b/i}
  ]},
  {id:'animal',name:'Động vật',children:[
    {id:'animal_pet',name:'Thú nuôi',re:/\b(cat|cats|dog|dogs|puppy|puppies|hamster|poodle|chihuahua|husky|maltese|panda|koala|meerkat|rabbit|rabbits)\b/i},
    {id:'animal_farm',name:'Gia súc & Nông trại',re:/\b(cow|cows|pig|pigs|piglet|piglets|sheep|goat|goats|chicken|chickens|duck|ducks|horse|horses|foal|farm|poultry)\b/i},
    {id:'animal_wild',name:'Động vật hoang dã',re:/\b(lion|lions|tiger|tigers|bear|bears|wolf|wolves|elephant|elephants|camel|camels|hippo|warthog|monkey|monkeys|zoo|wild|giraffe|giraffes)\b/i},
    {id:'animal_sea',name:'Động vật biển',re:/\b(fish|fishes|whale|whales|shark|sharks|dolphin|dolphins|seahorse|seahorses|octopus|octopuses|crab|lobster|shellfish|stingray|pufferfish|eels?|plankton)\b/i},
    {id:'animal_insect',name:'Côn trùng',re:/\b(bee|bees|butterfl|spider|spiders|snail|snails|insect|insects|ant|ants|beetle|beetles|mosquito)\b/i},
    {id:'animal_fantasy',name:'Sinh vật huyền bí',re:/\b(unicorn|unicorns|dragon|dragons|centaur|pegasus|bicorn|cryptid|cryptids|golem|gargoyle|gargoyles|mythical)\b/i}
  ]},
  {id:'food',name:'Đồ ăn',children:[
    {id:'food_fruit',name:'Trái cây & Rau củ',re:/\b(fruit|fruits|vegetable|vegetables|berry|berries|banana|apple|lemon|mango|pepper|pumpkin|citrus)\b/i},
    {id:'food_sweet',name:'Bánh & Đồ ngọt',re:/\b(cake|cakes|cupcake|cupcakes|cookie|cookies|dessert|desserts|candy|chocolate|waffles|ice cream|icecream|sweet)\b/i},
    {id:'food_meal',name:'Món ăn & Bữa ăn',re:/\b(burger|pizza|sushi|pasta|noodles|rice|salad|soup|meat|beef|breakfast|lunch|dinner|food|foods|restaurant|fastfood|snack|snacks)\b/i},
    {id:'food_drink',name:'Đồ uống',re:/\b(coffee|tea|juice|drinks?|water|soda|cocktail|beer|wine|coconut drinks)\b/i},
    {id:'food_kitchen',name:'Bếp & Dụng cụ ăn uống',re:/\b(kitchen|pan|pans|pot|pots|bowl|bowls|utensil|utensils|teapot|teapots|condiment|sauce|sauces)\b/i}
  ]},
  {id:'vehicle',name:'Xe cộ',children:[
    {id:'vehicle_land',name:'Đường bộ',re:/\b(car|cars|truck|trucks|bus|bicycle|bicycles|bike|motorcycle|motorbike|scooter|van|tractor|wheel|wheels|tire|tires|traffic|road)\b/i},
    {id:'vehicle_air',name:'Hàng không',re:/\b(airplane|airplanes|airport|pilot|pilots|plane|planes)\b/i},
    {id:'vehicle_sea',name:'Tàu thuyền',re:/\b(boat|boats|ship|ships|submarine|sail|sailing|lifeboat|lifeboats|ferry)\b/i},
    {id:'vehicle_space',name:'Vũ trụ',re:/\b(rocket|rockets|ufo|ufos|spaceship|space ship|rover|lunar rover|astronaut)\b/i}
  ]},
  {id:'nature',name:'Thiên nhiên',children:[
    {id:'nature_plants',name:'Cây cối & Hoa lá',re:/\b(flower|flowers|tree|trees|plant|plants|garden|gardening|forest|jungle|leaf|leaves|grass|mushroom|mushrooms|topiary)\b/i},
    {id:'nature_weather',name:'Thời tiết & Mùa',re:/\b(sun|sunset|storm|thunder|rain|snow|snowflake|winter|summer|autumn|spring|weather|wind|cloud|ice|arctic|cold|freezing)\b/i},
    {id:'nature_landscape',name:'Cảnh quan & Địa hình',re:/\b(mountain|volcano|river|lake|water|landscape|landform|island|biome|earth|underground|cave|caves)\b/i}
  ]},
  {id:'fashion',name:'Thời trang',children:[
    {id:'fashion_clothing',name:'Quần áo',re:/\b(clothes|clothing|dress|dresses|shirt|shirts|jacket|jackets|coat|coats|hoodie|hoodies|scarf|scarves|tie|ties|uniform|uniforms|pajama|pajamas)\b/i},
    {id:'fashion_accessory',name:'Phụ kiện',re:/\b(shoe|shoes|sneaker|sneakers|boot|boots|hat|hats|cap|caps|bag|bags|handbag|handbags|glasses|sunglasses|belt|belts|necklace|necklaces|bracelet|bracelets|ring|rings|earring|earrings|watch|watches)\b/i},
    {id:'fashion_beauty',name:'Tóc & Làm đẹp',re:/\b(hair|hairstyle|haircut|makeup|manicure|lipstick|nail|nails|beard|beards|mustache|mustaches|blonde|redhead|headband)\b/i}
  ]},
  {id:'fantasy',name:'Fantasy',children:[
    {id:'fantasy_magic',name:'Phép thuật',re:/\b(wizard|wizards|witch|witches|magic|spell|spellbook|potion|magician|fairy|fairies)\b/i},
    {id:'fantasy_undead',name:'Undead & Quái vật',re:/\b(vampire|vampires|zombie|zombies|skeleton|skeletons|ghost|ghosts|mummy|mummies|reaper|monster|monsters|demon|demons)\b/i},
    {id:'fantasy_myth',name:'Thần thoại & Sinh vật huyền bí',re:/\b(dragon|dragons|unicorn|unicorns|angel|angels|centaur|pegasus|golem|gargoyle|myth|mythical|knight|knights|castle|castles)\b/i}
  ]},
  {id:'sport',name:'Thể thao',children:[
    {id:'sport_ball',name:'Bóng & Sân đấu',re:/\b(football|soccer|basketball|baseball|volleyball|tennis|golf|ball|balls|stadium|referee|referees)\b/i},
    {id:'sport_combat',name:'Đối kháng & Võ thuật',re:/\b(boxing|karate|kung fu|wrestler|wrestlers|fencing|archery|shooting|sumo|fighter|fighters)\b/i},
    {id:'sport_outdoor',name:'Ngoài trời & Vận động',re:/\b(skating|skiing|swimming|diving|surfboard|surfboards|scuba|cycling|cyclists?|running|runners?|joggers?|climbing|climbers?|frisbee|racing|yoga|stretching)\b/i}
  ]}
];
/* Extra parent groups keep the picker readable: one broad theme per row,
 * with optional child themes instead of long labels joined by "/". */
CATEGORY_THEME_GROUPS.push(
  {id:'sea',name:'Biển cả',children:[
    {id:'sea_animals',name:'Sinh vật biển',re:/\b(fish|whale|shark|dolphin|seahorse|octopus|crab|lobster|stingray|shellfish|coral|jellyfish)\b/i},
    {id:'sea_boats',name:'Tàu thuyền & Hàng hải',re:/\b(boat|boats|ship|ships|submarine|sail|sailing|anchor|lifeboat|ferry|shipwreck|buoy)\b/i},
    {id:'sea_underwater',name:'Dưới nước',re:/\b(underwater|aquatic|marine|seabed|plankton|scuba|aquarium|aquapark)\b/i}
  ]},
  {id:'school',name:'Trường học',children:[
    {id:'school_classroom',name:'Lớp học',re:/\b(school|classroom|teacher|student|kindergarten|college|university)\b/i},
    {id:'school_stationery',name:'Sách vở & Văn phòng phẩm',re:/\b(book|books|pen|pencil|notebook|backpack|stationery|manuscript|reading)\b/i},
    {id:'school_science',name:'Học tập & Khoa học',re:/\b(mathematics|science|laboratory|lab|education|library)\b/i}
  ]},
  {id:'home',name:'Nhà cửa',children:[
    {id:'home_furniture',name:'Nội thất',re:/\b(furniture|sofa|chair|table|cabinet|bed|bedroom|shelf|shelves|lamp)\b/i},
    {id:'home_kitchen',name:'Bếp & Ăn uống',re:/\b(kitchen|pan|pot|bowl|utensil|sink|cooking|appliance)\b/i},
    {id:'home_cleaning',name:'Phòng tắm & Dọn dẹp',re:/\b(bathroom|bath|towel|cleaning|mop|bucket|soap|hygiene)\b/i}
  ]},
  {id:'art',name:'Nghệ thuật',children:[
    {id:'art_music',name:'Âm nhạc',re:/\b(music|musician|singer|guitar|violin|instrument|choir|drummer|composer|maracas)\b/i},
    {id:'art_visual',name:'Hội họa & Hình ảnh',re:/\b(art|paint|painting|painter|photography|camera|film|movie|graffiti|mosaic)\b/i},
    {id:'art_craft',name:'Thủ công & Biểu diễn',re:/\b(craft|origami|knitting|sewing|pottery|circus|theatre|dance|dancer|balloon|bouquet)\b/i}
  ]},
  {id:'science',name:'Khoa học',children:[
    {id:'science_technology',name:'Công nghệ',re:/\b(robot|technology|computer|laptop|phone|battery|electronics|device|cyberpunk|cyborg)\b/i},
    {id:'science_medical',name:'Y sinh',re:/\b(medical|medicine|virus|microbe|anatomical|organ|biohazard|health)\b/i},
    {id:'science_engineering',name:'Kỹ thuật',re:/\b(engineer|engineering|mechanic|mechanics|electrician|machine|energy|nuclear|metal)\b/i}
  ]},
  {id:'travel',name:'Du lịch',children:[
    {id:'travel_places',name:'Địa điểm & Thành phố',re:/\b(city|cities|museum|park|street|landmark|station|hotel|airport|tower|lighthouse)\b/i},
    {id:'travel_vacation',name:'Nghỉ dưỡng & Dã ngoại',re:/\b(beach|camp|camping|vacation|holiday|island|tourist|tourism|backpacker)\b/i},
    {id:'travel_navigation',name:'Bản đồ & Chỉ đường',re:/\b(map|maps|navigation|road signs?|rover|route|traffic)\b/i}
  ]},
  {id:'festival',name:'Lễ hội',children:[
    {id:'festival_holiday',name:'Ngày lễ',re:/\b(christmas|halloween|valentine|easter|holiday|new year|lunar new year)\b/i},
    {id:'festival_party',name:'Tiệc & Sinh nhật',re:/\b(birthday|party|parties|celebration|cake|gifts?)\b/i},
    {id:'festival_ceremony',name:'Cưới hỏi & Sự kiện',re:/\b(wedding|concert|parade|carnival|festival|red carpet)\b/i}
  ]},
  {id:'object',name:'Đồ vật',children:[
    {id:'object_container',name:'Hộp & Vật chứa',re:/\b(box|boxes|barrel|barrels|bottle|bottles|basket|baskets|bucket|container|jar|jars|treasure chest)\b/i},
    {id:'object_device',name:'Thiết bị & Dụng cụ',re:/\b(clock|camera|phone|computer|lamp|key|lock|mirror|umbrella|pencil|watch)\b/i},
    {id:'object_decor',name:'Trang trí & Nội thất nhỏ',re:/\b(vase|candles?|rugs?|curtain|curtains|frame|calendar|bells?)\b/i}
  ]},
  {id:'people',name:'Con người',children:[
    {id:'people_face',name:'Khuôn mặt & Tóc',re:/\b(face|faces|hair|haired|beard|mustache|eyes?|ears?|lips?|blonde|redhead|bald|hooded)\b/i},
    {id:'people_emotion',name:'Cảm xúc & Tư thế',re:/\b(emotion|angry|sad|crying|smiling|sneezing|sleepy|crowd|couple)\b/i},
    {id:'people_body',name:'Cơ thể & Trang phục người',re:/\b(body|body parts|skin|uniformed|mother|father|children|men|women|girls?|boys?)\b/i}
  ]},
  {id:'health',name:'Sức khỏe',children:[
    {id:'health_medical',name:'Y tế & Sơ cứu',re:/\b(doctor|nurse|medical|medicine|first aid|patient|injury|bandaged|hospital)\b/i},
    {id:'health_hygiene',name:'Vệ sinh & Chăm sóc',re:/\b(hygiene|nail care|nail polish|makeup|manicure|bath|cleaning)\b/i},
    {id:'health_fitness',name:'Thể chất',re:/\b(exercise|exercising|fitness|gym|stretching|swimming|healthy)\b/i}
  ]},
  {id:'weather',name:'Thời tiết',children:[
    {id:'weather_season',name:'Mùa & Nhiệt độ',re:/\b(winter|summer|autumn|spring|snow|snowflake|ice|arctic|cold|freezing|heating)\b/i},
    {id:'weather_storm',name:'Mưa bão',re:/\b(rain|rainy|storm|thunder|wind|fog|smoke)\b/i},
    {id:'weather_climate',name:'Khí hậu & Thiên nhiên',re:/\b(climate|weather|volcano|earthquake|fire|fireplace|windmill)\b/i}
  ]},
  {id:'society',name:'Xã hội',children:[
    {id:'society_office',name:'Văn phòng & Công việc',re:/\b(office|staff|business|commerce|customer|service|banking)\b/i},
    {id:'society_law',name:'Luật pháp & Chính quyền',re:/\b(courtroom|court|law|justice|government|elections?|politics|police)\b/i},
    {id:'society_shopping',name:'Mua sắm & Dịch vụ',re:/\b(shopping|store|market|money|bank|delivery|customer)\b/i}
  ]}
);

const CATEGORY_THEME_TAG_CACHE=new Map();
function categoryThemeTags(name){
  const cacheKey=String(name||'');if(CATEGORY_THEME_TAG_CACHE.has(cacheKey))return CATEGORY_THEME_TAG_CACHE.get(cacheKey);
  const text=cacheKey.toLowerCase().replace(/[_-]+/g,' ');
  const flat=inferCategoryThemes(name),parents=new Set(flat),children={};
  CATEGORY_THEME_GROUPS.forEach(group=>{
    const hits=group.children.filter(ch=>ch.re.test(text)).map(ch=>ch.id);
    if(hits.length){parents.add(group.id);children[group.id]=hits;}
  });
  const out={parents:[...parents],children};CATEGORY_THEME_TAG_CACHE.set(cacheKey,out);return out;
}
function categoryThemeChildren(parent){
  return (CATEGORY_THEME_GROUPS.find(g=>g.id===parent)||{}).children||[];
}
function categoryThemeDisplay(name){
  const tags=categoryThemeTags(name),parts=[];
  tags.parents.forEach(id=>{
    const group=CATEGORY_THEME_GROUPS.find(g=>g.id===id);if(!group)return;
    const childIds=tags.children[id]||[],children=childIds.map(cid=>(group.children||[]).find(c=>c.id===cid)).filter(Boolean).map(c=>c.name);
    parts.push(group.name+(children.length?' › '+children.slice(0,2).join(', '):''));
  });
  return parts.length?parts.slice(0,3).join(' · '):'Khác';
}

function setupThemeFilters(parent,child,initialParent='',initialChild='',onChange=()=>{}){
  const fillParents=()=>{parent.innerHTML='<option value=\"\">Tất cả theme</option>'+CATEGORY_THEME_GROUPS.map(g=>`<option value=\"${g.id}\">${esc(g.name)}</option>`).join('');parent.value=initialParent||'';};
  const fillChildren=()=>{const list=categoryThemeChildren(parent.value);child.innerHTML='<option value=\"\">Tất cả</option>'+list.map(g=>`<option value=\"${g.id}\">${esc(g.name)}</option>`).join('');child.value=list.some(x=>x.id===initialChild)?initialChild:'';};
  fillParents();fillChildren();
  parent.onchange=()=>{initialParent=parent.value;initialChild='';fillChildren();onChange(parent.value,child.value);};
  child.onchange=()=>{initialChild=child.value;onChange(parent.value,child.value);};
  return {refresh:()=>{fillChildren();onChange(parent.value,child.value);}};
}
