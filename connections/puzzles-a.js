// Daily Connections puzzle bank, part A (puzzles 1-30).
// Each puzzle has 4 groups of 4 words, in order: yellow, green, blue, purple.
// Format per group: "Category name: WORD,WORD,WORD,WORD".
// Original categories and word lists written for this site.
window.CONN_PUZZLES_A = [
  [
    "Wisconsin cities: MADISON,MILWAUKEE,KENOSHA,RACINE",
    "Cheeses: CHEDDAR,COLBY,GOUDA,MUENSTER",
    "On a diner table: KETCHUP,MUSTARD,NAPKINS,STRAWS",
    "___ dog: HOT,CORN,LAP,PRAIRIE"
  ],
  [
    "Snow day gear: SLED,MITTENS,BOOTS,SCARF",
    "Hot drinks: COCOA,CIDER,COFFEE,TEA",
    "Soups: CHILI,CHOWDER,BISQUE,GUMBO",
    "Before SNOW: FLAKE,BALL,MAN,PLOW"
  ],
  [
    "At the lake: CANOE,DOCK,OAR,PIER",
    "Fish: BASS,PIKE,TROUT,WALLEYE",
    "In a tackle box: LURES,HOOKS,BOBBERS,SINKERS",
    "Rhymes with LAKE: BAKE,CAKE,RAKE,WAKE"
  ],
  [
    "Breakfast foods: PANCAKES,EGGS,BACON,TOAST",
    "Farm animals: COW,PIG,HORSE,CHICKEN",
    "Farm places: BARN,SILO,PASTURE,ORCHARD",
    "Rhymes with PIG: BIG,DIG,FIG,WIG"
  ],
  [
    "Movie snacks: POPCORN,CANDY,NACHOS,SODA",
    "Movie genres: COMEDY,HORROR,WESTERN,THRILLER",
    "At the movie theater: TICKETS,SCREEN,PROJECTOR,SEATS",
    "Before LIGHT: SPOT,FLASH,NIGHT,DAY"
  ],
  [
    "Garden tools: SHOVEL,RAKE,HOE,TROWEL",
    "Flowers: TULIP,DAISY,ROSE,SUNFLOWER",
    "In a garden bed: SOIL,SEEDS,MULCH,WEEDS",
    "Rhymes with HOE: LOW,ROW,SEW,TOE"
  ],
  [
    "Kitchen appliances: OVEN,FRIDGE,MIXER,BLENDER",
    "Kitchen utensils: WHISK,SPATULA,LADLE,TONGS",
    "Baking ingredients: FLOUR,SUGAR,YEAST,BUTTER",
    "Rhymes with STEW: DO,FEW,NEW,TWO"
  ],
  [
    "School supplies: PENCIL,PAPER,ERASER,RULER",
    "School rooms: CLASSROOM,LIBRARY,GYMNASIUM,CAFETERIA",
    "School subjects: MATH,SCIENCE,HISTORY,MUSIC",
    "Before BELL: DOOR,DINNER,COW,BARB"
  ],
  [
    "Road signs: STOP,YIELD,MERGE,EXIT",
    "Car parts: WHEEL,BRAKE,ENGINE,MIRROR",
    "Road trip snacks: JERKY,CHIPS,PRETZELS,COOKIES",
    "Before SIDE: ROAD,BED,HILL,SEA"
  ],
  [
    "Pets: DOG,CAT,RABBIT,HAMSTER",
    "Pet supplies: LEASH,COLLAR,KIBBLE,LITTER",
    "Dog breeds: POODLE,BEAGLE,TERRIER,COLLIE",
    "Rhymes with CAT: BAT,HAT,MAT,RAT"
  ],
  [
    "Coffee drinks: LATTE,MOCHA,ESPRESSO,CAPPUCCINO",
    "Bakery treats: SCONE,MUFFIN,CROISSANT,DANISH",
    "Coffee shop things: BARISTA,COUNTER,GRINDER,REGISTER",
    "Before BEAN: COFFEE,JELLY,KIDNEY,LIMA"
  ],
  [
    "Thunderstorm words: THUNDER,LIGHTNING,RAIN,WIND",
    "Winter precipitation: SNOW,SLEET,HAIL,FROST",
    "Weather forecast words: SUNNY,CLOUDY,HUMID,BREEZY",
    "Rhymes with SNOW: GLOW,FLOW,GROW,THROW"
  ],
  [
    "Team sports: BASEBALL,FOOTBALL,BASKETBALL,HOCKEY",
    "Sports gear: BAT,PUCK,RACKET,HELMET",
    "Sports venues: STADIUM,ARENA,FIELD,COURT",
    "Before PACK: BACK,ICE,WOLF,SIX"
  ],
  [
    "Supper club plates: STEAK,SHRIMP,FISH,LOBSTER",
    "Salad bar items: LETTUCE,TOMATO,CUCUMBER,CROUTONS",
    "Cocktails: MARTINI,MARGARITA,MOJITO,MANHATTAN",
    "Before FRY: STIR,DEEP,PAN,AIR"
  ],
  [
    "At the library: NOVELS,MAGAZINES,JOURNALS,CATALOGS",
    "Book parts: COVER,SPINE,PAGES,CHAPTER",
    "Library sections: FICTION,BIOGRAPHY,REFERENCE,CHILDREN",
    "Before MARK: BOOK,BENCH,LAND,POST"
  ],
  [
    "Hand tools: HAMMER,WRENCH,SCREWDRIVER,PLIERS",
    "Fasteners: NAIL,SCREW,BOLT,RIVET",
    "Hardware store aisles: PAINT,PLUMBING,ELECTRICAL,GARDENING",
    "___ wrench: MONKEY,PIPE,SOCKET,ALLEN"
  ],
  [
    "Picnic foods: SANDWICHES,HOTDOGS,CHIPS,WATERMELON",
    "Picnic gear: BLANKET,BASKET,COOLER,CHAIRS",
    "Park things: TREES,GRASS,PLAYGROUND,POND",
    "Rhymes with PARK: DARK,MARK,SHARK,SPARK"
  ],
  [
    "TV controls: REMOTE,CHANNEL,VOLUME,MUTE",
    "TV genres: SITCOM,CARTOON,NEWS,DOCUMENTARY",
    "Living room furniture: SOFA,ARMCHAIR,OTTOMAN,BOOKCASE",
    "Rhymes with COUCH: GROUCH,SLOUCH,POUCH,VOUCH"
  ],
  [
    "Office supplies: STAPLER,TAPE,SCISSORS,ENVELOPES",
    "Office furniture: DESK,CHAIR,BOOKSHELF,CABINET",
    "Meeting words: AGENDA,MINUTES,QUORUM,MOTION",
    "Before CASE: SUIT,BRIEF,SHOW,STAIR"
  ],
  [
    "Musical instruments: PIANO,GUITAR,DRUM,VIOLIN",
    "Music genres: JAZZ,BLUES,COUNTRY,FOLK",
    "Parts of a song: CHORUS,VERSE,BRIDGE,HOOK",
    "Before NOTE: KEY,FOOT,SIDE,BANK"
  ],
  [
    "Driving actions: STEER,BRAKE,PARK,TURN",
    "Road types: STREET,AVENUE,LANE,HIGHWAY",
    "Dashboard things: SPEEDOMETER,ODOMETER,RADIO,GLOVEBOX",
    "Before DRIVE: HARD,TEST,OVER,THUMB"
  ],
  [
    "Beach items: TOWEL,SUNSCREEN,UMBRELLA,SANDALS",
    "By the ocean: WAVES,TIDE,SHELLS,SEAWEED",
    "Beach activities: SWIMMING,SURFING,SUNBATHING,SNORKELING",
    "Rhymes with SAND: BAND,HAND,LAND,STAND"
  ],
  [
    "Fair food: CORNDOG,LEMONADE,TAFFY,PRETZEL",
    "Judged at a county fair: PUMPKIN,PIE,QUILT,PRESERVES",
    "Carnival rides: CAROUSEL,FERRIS,COASTER,TWISTER",
    "Before WHEEL: SPARE,FLY,WAGON,WATER"
  ],
  [
    "Grocery store sections: PRODUCE,DAIRY,BAKERY,FROZEN",
    "Things in a cart: CEREAL,PASTA,SOUP,JUICE",
    "At the checkout: CASHIER,RECEIPT,COUPON,BAGGER",
    "Rhymes with CART: DART,HEART,PART,START"
  ],
  [
    "In the night sky: MOON,STAR,PLANET,COMET",
    "Constellations: ORION,LEO,TAURUS,LYRA",
    "Camping at night: TELESCOPE,LANTERN,CAMPFIRE,MARSHMALLOW",
    "Before LIGHT: SUN,FIRE,DAY,FLOOD"
  ],
  [
    "Joints: ELBOW,KNEE,SHOULDER,ANKLE",
    "At the doctor's office: STETHOSCOPE,THERMOMETER,BANDAGE,PRESCRIPTION",
    "Cold symptoms: COUGH,FEVER,SNIFFLES,HEADACHE",
    "___ ache: STOMACH,BACK,EAR,TOOTH"
  ],
  [
    "Autumn things: LEAVES,ACORNS,SWEATER,CIDER",
    "Fall colors: ORANGE,RED,YELLOW,BROWN",
    "Bonfire items: LOGS,KINDLING,MATCHES,SPARKS",
    "___ leaf: MAPLE,CLOVER,TEA,GOLD"
  ],
  [
    "Car window words: DEFROST,WIPERS,HEATER,SCRAPER",
    "Winter hazards: ICE,SLUSH,BLIZZARD,SNOWBANK",
    "Winter clothing: PARKA,GLOVES,MUFFLER,BOOTS",
    "Rhymes with ICE: NICE,RICE,MICE,TWICE"
  ],
  [
    "Pizza toppings: PEPPERONI,MUSHROOMS,OLIVES,SAUSAGE",
    "Italian dishes: LASAGNA,RAVIOLI,RISOTTO,GNOCCHI",
    "Pizza order words: SLICE,CRUST,DELIVERY,BOX",
    "___ pie: APPLE,CHERRY,PECAN,CUSTARD"
  ],
  [
    "Fishing gear: ROD,REEL,TACKLE,BAIT",
    "Bait types: WORMS,MINNOWS,LEECHES,GRUBS",
    "Fish species: BLUEGILL,CRAPPIE,MUSKIE,PERCH",
    "Before LINE: FISHING,CLOTHES,FINISH,SIDE"
  ]
];
