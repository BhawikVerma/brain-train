// Rare finds categories. Each has three tiers: [common, uncommon, rare] worth 1, 2 and 3 points.
// Items are comma-separated; '/' separates accepted spellings (the first is shown).
// shortcut: rarity tiers are hand-judged, not measured; adjust any tier that feels wrong.
export default [
  { q: 'Countries in Africa', tiers: [
    'Egypt, Nigeria, Kenya, South Africa, Morocco, Ethiopia, Ghana, Algeria, Tunisia, Libya, Sudan, Somalia, Uganda, Tanzania, Zimbabwe, Madagascar, Senegal, Cameroon, Angola, Rwanda',
    "Democratic Republic of the Congo/DRC/DR Congo/Congo-Kinshasa, Republic of the Congo/Congo/Congo-Brazzaville, Mozambique, Zambia, Namibia, Botswana, Mali, Niger, Ivory Coast/Côte d'Ivoire, South Sudan, Malawi, Sierra Leone, Liberia, Chad, Burkina Faso, Gabon, Eritrea, Mauritius, Lesotho, Benin, Togo, Guinea, Mauritania, Burundi",
    'Djibouti, Eswatini/Swaziland, Gambia/The Gambia, Guinea-Bissau, Equatorial Guinea, Cape Verde/Cabo Verde, Comoros, Seychelles, São Tomé and Príncipe/Sao Tome, Central African Republic/CAR',
  ] },
  { q: 'Chemical elements', tiers: [
    'Hydrogen, Helium, Lithium, Carbon, Nitrogen, Oxygen, Fluorine, Neon, Sodium, Magnesium, Aluminium/Aluminum, Silicon, Phosphorus, Sulfur/Sulphur, Chlorine, Argon, Potassium, Calcium, Iron, Copper, Zinc, Silver, Gold, Mercury, Lead, Tin, Nickel, Uranium, Plutonium, Iodine, Platinum, Titanium, Cobalt, Chromium, Radon, Radium',
    'Beryllium, Boron, Scandium, Vanadium, Manganese, Gallium, Germanium, Arsenic, Selenium, Bromine, Krypton, Rubidium, Strontium, Yttrium, Zirconium, Niobium, Molybdenum, Ruthenium, Rhodium, Palladium, Cadmium, Indium, Antimony, Tellurium, Xenon, Caesium/Cesium, Barium, Lanthanum, Cerium, Neodymium, Europium, Tantalum, Tungsten, Osmium, Iridium, Bismuth, Polonium, Astatine, Francium, Thorium, Americium, Curium, Californium, Einsteinium, Fermium, Mendelevium, Nobelium',
    'Technetium, Praseodymium, Promethium, Samarium, Gadolinium, Terbium, Dysprosium, Holmium, Erbium, Thulium, Ytterbium, Lutetium, Hafnium, Rhenium, Thallium, Actinium, Protactinium, Neptunium, Berkelium, Lawrencium, Rutherfordium, Dubnium, Seaborgium, Bohrium, Hassium, Meitnerium, Darmstadtium, Roentgenium, Copernicium, Nihonium, Flerovium, Moscovium, Livermorium, Tennessine, Oganesson',
  ] },
  { q: 'Countries in Europe', tiers: [
    'France, Germany, Italy, Spain, Portugal, United Kingdom/UK/Britain/Great Britain, Ireland, Netherlands/Holland, Belgium, Switzerland, Austria, Poland, Greece, Sweden, Norway, Denmark, Finland, Russia, Ukraine, Iceland, Czech Republic/Czechia, Hungary, Turkey/Türkiye',
    'Romania, Bulgaria, Serbia, Croatia, Slovakia, Slovenia, Luxembourg, Monaco, Belarus, Lithuania, Latvia, Estonia, Albania, Bosnia and Herzegovina/Bosnia, Montenegro, North Macedonia/Macedonia, Moldova, Malta, Cyprus, Vatican City/Vatican/Holy See',
    'Andorra, Liechtenstein, San Marino, Kosovo, Georgia, Armenia, Azerbaijan, Kazakhstan',
  ] },
  { q: 'Musical instruments', tiers: [
    'Piano, Guitar, Violin, Drums/Drum, Flute, Trumpet, Saxophone/Sax, Cello, Harp, Clarinet, Bass guitar/Bass, Keyboard, Ukulele, Harmonica, Accordion, Trombone, Tuba, Organ, Xylophone, Tambourine, Triangle, Banjo',
    'Oboe, Bassoon, Viola, French horn/Horn, Piccolo, Mandolin, Sitar, Tabla, Bagpipes, Recorder, Cymbals/Cymbal, Timpani, Glockenspiel, Marimba, Harpsichord, Lute, Synthesizer/Synth, Double bass/Contrabass/Upright bass, Bongos, Congas, Castanets, Didgeridoo, Kazoo, Steel drum/Steelpan, Melodica, Vibraphone',
    'Theremin, Hurdy-gurdy, Celesta, Shamisen, Koto, Erhu, Sarod, Santoor/Santur, Veena, Shehnai, Oud, Balalaika, Bouzouki, Cor anglais/English horn, Contrabassoon, Euphonium, Flugelhorn, Sousaphone, Cornet, Harmonium, Dulcimer, Zither, Kalimba/Thumb piano, Ocarina, Mbira, Djembe, Cajon, Tanpura/Tambura, Mridangam, Dhol, Bansuri, Sarangi, Kora, Pipa, Guzheng, Handpan/Hang, Lyre, Glass harmonica',
  ] },
  { q: 'Bones of the human body', tiers: [
    'Skull/Cranium, Femur/Thigh bone, Rib/Ribs, Vertebrae/Vertebra/Spine/Backbone, Pelvis/Hip bone, Mandible/Jaw/Jawbone, Clavicle/Collarbone, Patella/Kneecap, Scapula/Shoulder blade, Sternum/Breastbone, Tibia/Shin bone, Humerus',
    'Fibula, Radius, Ulna, Carpals/Carpal, Metacarpals/Metacarpal, Metatarsals/Metatarsal, Tarsals/Tarsal, Phalanges/Phalanx, Sacrum, Coccyx/Tailbone, Maxilla, Hyoid, Stapes/Stirrup, Incus/Anvil, Malleus/Hammer, Calcaneus/Heel bone, Talus/Ankle bone, Atlas, Axis, Ilium, Ischium, Pubis, Zygomatic/Cheekbone',
    'Scaphoid, Lunate, Triquetrum, Pisiform, Trapezium, Trapezoid, Capitate, Hamate, Cuboid, Navicular, Cuneiform/Cuneiforms, Sphenoid, Ethmoid, Vomer, Lacrimal, Palatine, Nasal bone/Nasal, Occipital, Parietal, Temporal, Frontal, Sesamoid, Manubrium, Xiphoid',
  ] },
  { q: 'Planets, dwarf planets and moons', tiers: [
    'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, Moon/The Moon/Luna',
    'Titan, Europa, Io, Ganymede, Callisto, Phobos, Deimos, Triton, Enceladus, Ceres, Eris, Charon',
    'Haumea, Makemake, Sedna, Gonggong, Quaoar, Oberon, Titania, Miranda, Ariel, Umbriel, Puck, Mimas, Tethys, Dione, Rhea, Iapetus, Hyperion, Phoebe, Janus, Epimetheus, Pandora, Prometheus, Nereid, Proteus, Larissa, Amalthea, Himalia, Metis, Adrastea, Thebe, Styx, Nix, Kerberos, Hydra, Dysnomia',
  ] },
  { q: 'Fruits', tiers: [
    'Apple, Banana, Orange, Mango, Grape/Grapes, Strawberry, Pineapple, Watermelon, Lemon, Lime, Cherry, Peach, Pear, Plum, Kiwi, Papaya, Coconut, Pomegranate, Guava, Blueberry, Raspberry, Melon, Apricot, Avocado, Fig',
    'Lychee/Litchi, Dragon fruit/Pitaya, Passion fruit, Jackfruit, Durian, Persimmon, Cranberry, Blackberry, Gooseberry, Grapefruit, Tangerine, Mandarin, Clementine, Nectarine, Cantaloupe, Honeydew, Date/Dates, Mulberry, Quince, Star fruit/Carambola, Custard apple/Sugar apple/Sitaphal, Olive, Tomato, Kumquat, Tamarind, Pomelo, Amla/Indian gooseberry, Chikoo/Sapodilla/Chiku',
    'Rambutan, Mangosteen, Longan, Loquat, Feijoa, Salak/Snake fruit, Soursop/Graviola, Jabuticaba, Tamarillo, Pawpaw, Medlar, Elderberry, Lingonberry, Cloudberry, Currant/Blackcurrant/Redcurrant, Physalis/Cape gooseberry, Ackee, Breadfruit, Jujube/Ber, Jamun/Java plum, Bael, Karonda, Kokum, Ugli fruit, Yuzu, Bergamot, Huckleberry, Boysenberry, Cherimoya, Acerola, Cupuaçu, Marula, Kiwano/Horned melon',
  ] },
  { q: 'Indian states and union territories', tiers: [
    'Maharashtra, Uttar Pradesh/UP, Kerala, Tamil Nadu, Karnataka, Gujarat, Rajasthan, Punjab, Delhi/NCT, Goa, West Bengal, Bihar, Madhya Pradesh/MP, Telangana, Andhra Pradesh, Haryana, Jammu and Kashmir/J&K/Kashmir, Assam, Odisha/Orissa, Himachal Pradesh',
    'Uttarakhand/Uttaranchal, Jharkhand, Chhattisgarh, Sikkim, Manipur, Meghalaya, Mizoram, Nagaland, Tripura, Arunachal Pradesh, Ladakh, Chandigarh, Puducherry/Pondicherry, Andaman and Nicobar Islands/Andaman and Nicobar',
    'Lakshadweep, Dadra and Nagar Haveli and Daman and Diu/Dadra and Nagar Haveli/Daman and Diu',
  ] },
  { q: 'Greek gods, titans and spirits', tiers: [
    'Zeus, Hera, Poseidon, Hades, Athena, Apollo, Artemis, Ares, Aphrodite, Hermes, Dionysus, Hephaestus, Demeter',
    'Hestia, Persephone, Eros, Nike, Hecate, Pan, Helios, Selene, Eos, Gaia/Gaea, Uranus/Ouranos, Cronus/Kronos, Rhea, Nemesis, Iris, Hypnos, Thanatos, Tyche, Morpheus, Atlas, Prometheus',
    'Hebe, Eris, Nyx, Erebus, Chaos, Tartarus, Themis, Mnemosyne, Hyperion, Oceanus, Tethys, Phoebe, Coeus, Crius, Iapetus, Theia, Metis, Leto, Dione, Asclepius, Aeolus, Boreas, Zephyrus, Notus, Eurus, Triton, Proteus, Nereus, Amphitrite, Harmonia, Deimos, Phobos, Enyo, Hygieia, Pontus, Ananke, Aether, Hemera, Plutus, Maia, Epimetheus',
  ] },
  { q: 'Programming languages', tiers: [
    'Python, Java, JavaScript/JS, C, C++/CPP, C#/C sharp, PHP, Ruby, Swift, Go/Golang, Kotlin, Rust, SQL, TypeScript/TS, R, MATLAB',
    'Scala, Perl, Haskell, Lua, Dart, Julia, Fortran, COBOL, Pascal, Assembly/ASM, Objective-C/ObjC, Elixir, Erlang, Clojure, F#/F sharp, Groovy, Visual Basic/VB/VBA, Bash/Shell, PowerShell, Lisp, Scheme, Prolog, BASIC, Delphi, Solidity, Zig',
    'Ada, OCaml, Smalltalk, APL, Forth, Nim, Crystal, Racket, Elm, PureScript, Idris, Agda, Coq, Simula, ALGOL, Logo, Scratch, Brainfuck, J, D, VHDL, Verilog, ABAP, SAS, Tcl, AWK, Common Lisp, Modula-2, Apex, Hack, Haxe, Chapel, Mojo, Gleam, Odin',
  ] },
  { q: 'Dog breeds', tiers: [
    'Labrador/Labrador Retriever/Lab, Golden Retriever, German Shepherd/Alsatian, Bulldog, Poodle, Beagle, Rottweiler, Dachshund/Sausage dog, Chihuahua, Pug, Husky/Siberian Husky, Dalmatian, Boxer, Doberman/Dobermann, Pomeranian, Shih Tzu, Great Dane, Border Collie, Yorkshire Terrier/Yorkie, Cocker Spaniel, Pit Bull, Corgi/Welsh Corgi, Chow Chow, Saint Bernard/St Bernard',
    'French Bulldog/Frenchie, Bernese Mountain Dog, Australian Shepherd, Shiba Inu, Akita, Maltese, Bichon Frise, Basset Hound, Bloodhound, Greyhound, Whippet, Jack Russell/Jack Russell Terrier, Schnauzer, Samoyed, Newfoundland, Mastiff, Bull Terrier, Shar Pei, Rough Collie/Collie, Irish Setter, Weimaraner, Vizsla, Cavalier King Charles Spaniel/Cavalier, Afghan Hound, Alaskan Malamute/Malamute, Havanese, Lhasa Apso, Papillon, Pekingese, Scottish Terrier/Scottie, West Highland White Terrier/Westie, Staffordshire Bull Terrier/Staffy, Cane Corso, Rhodesian Ridgeback, Borzoi, Saluki, Great Pyrenees, Old English Sheepdog, Shetland Sheepdog/Sheltie, Boston Terrier',
    'Basenji, Komondor, Puli, Xoloitzcuintli/Xolo, Azawakh, Otterhound, Lagotto Romagnolo, Kooikerhondje, Leonberger, Tibetan Mastiff, Rajapalayam, Mudhol Hound/Caravan Hound, Chippiparai, Kombai, Indian Pariah/Indie, Bully Kutta, Kanni, Sloughi, Peruvian Inca Orchid, Norwegian Lundehund, Dandie Dinmont Terrier, Bedlington Terrier, Skye Terrier, Cesky Terrier, Catahoula, Plott Hound, Briard, Kuvasz, Anatolian Shepherd/Kangal, Pumi, Schipperke, Keeshond, Affenpinscher, Brussels Griffon, Chinese Crested, Ibizan Hound, Pharaoh Hound, Portuguese Water Dog, Spinone Italiano, Neapolitan Mastiff, Dogo Argentino, Boerboel, Tosa',
  ] },
  { q: 'Capital cities of Europe', tiers: [
    'London, Paris, Berlin, Rome, Madrid, Lisbon, Amsterdam, Brussels, Vienna, Athens, Moscow, Dublin, Oslo, Stockholm, Copenhagen, Helsinki, Warsaw, Prague, Budapest, Bern',
    'Bucharest, Sofia, Belgrade, Zagreb, Ljubljana, Bratislava, Kyiv/Kiev, Minsk, Vilnius, Riga, Tallinn, Reykjavik, Luxembourg, Monaco, Valletta, Nicosia, Tirana, Sarajevo, Skopje, Podgorica, Chisinau, Ankara, Vatican City',
    'Andorra la Vella, Vaduz, San Marino, Pristina, Tbilisi, Yerevan, Baku, Astana',
  ] },
  { q: 'Plays by Shakespeare', tiers: [
    "Hamlet, Macbeth, Romeo and Juliet, Othello, King Lear, A Midsummer Night's Dream/Midsummer Night's Dream, The Tempest/Tempest, Julius Caesar, The Merchant of Venice/Merchant of Venice, Much Ado About Nothing, Twelfth Night",
    "As You Like It, The Taming of the Shrew/Taming of the Shrew, Richard III/Richard the Third/Richard 3, Henry V/Henry the Fifth/Henry 5, Antony and Cleopatra, The Comedy of Errors/Comedy of Errors, The Merry Wives of Windsor/Merry Wives of Windsor, The Winter's Tale/Winter's Tale, Measure for Measure, Coriolanus, Titus Andronicus, All's Well That Ends Well, Richard II/Richard the Second/Richard 2",
    "Cymbeline, Pericles, Timon of Athens, Troilus and Cressida, The Two Gentlemen of Verona/Two Gentlemen of Verona, Love's Labour's Lost, King John, Henry IV Part 1/Henry IV/1 Henry IV, Henry IV Part 2/2 Henry IV, Henry VI Part 1/1 Henry VI, Henry VI Part 2/2 Henry VI, Henry VI Part 3/3 Henry VI, Henry VIII/Henry the Eighth/Henry 8, The Two Noble Kinsmen/Two Noble Kinsmen, Edward III",
  ] },
  { q: 'Olympic sports and events', tiers: [
    'Athletics/Track and field, Swimming, Football/Soccer, Basketball, Tennis, Boxing, Gymnastics, Cycling, Wrestling, Hockey/Field hockey, Volleyball, Badminton, Table tennis/Ping pong, Archery, Shooting, Weightlifting, Rowing, Judo, Fencing, Diving, Skiing/Alpine skiing, Ice hockey, Figure skating, Snowboarding',
    'Handball, Water polo, Sailing, Canoeing/Canoe/Kayaking, Equestrian/Horse riding, Taekwondo, Triathlon, Golf, Rugby/Rugby sevens, Beach volleyball, Karate, Surfing, Skateboarding, Sport climbing/Climbing, Artistic swimming/Synchronized swimming, Trampoline, Modern pentathlon/Pentathlon, Bobsleigh/Bobsled, Luge, Skeleton, Curling, Biathlon, Speed skating, Ski jumping, Cross-country skiing, Freestyle skiing, Nordic combined, Breaking/Breakdancing, Marathon, Decathlon, Javelin, Pole vault',
    'Short track/Short track speed skating, Rhythmic gymnastics, BMX, Mountain biking, Open water swimming/Marathon swimming, Ski mountaineering, 3x3 basketball, Canoe slalom, Dressage, Show jumping, Eventing, Keirin, Madison, Omnium, Steeplechase, Heptathlon, Race walking, Hammer throw, Discus, Shot put, Triple jump, Cricket, Lacrosse, Squash, Flag football, Baseball, Softball, Tug of war, Polo',
  ] },
  { q: 'Organs and parts of the human body', tiers: [
    'Heart, Brain, Lung/Lungs, Liver, Kidney/Kidneys, Stomach, Skin, Eye/Eyes, Ear/Ears, Tongue, Nose, Bladder/Urinary bladder, Pancreas, Intestine/Intestines/Gut',
    'Spleen, Gallbladder, Appendix, Small intestine, Large intestine/Colon, Oesophagus/Esophagus/Food pipe, Thyroid/Thyroid gland, Uterus/Womb, Ovary/Ovaries, Testis/Testes/Testicles, Prostate, Larynx/Voice box, Trachea/Windpipe, Diaphragm, Adrenal glands/Adrenal gland/Adrenals, Pituitary gland/Pituitary, Thymus, Tonsils, Rectum, Duodenum, Spinal cord',
    'Pineal gland/Pineal, Hypothalamus, Parathyroid/Parathyroid glands, Mesentery, Pharynx, Epiglottis, Cochlea, Retina, Cerebellum, Medulla oblongata/Medulla, Interstitium, Jejunum, Ileum, Cecum/Caecum, Urethra, Ureter/Ureters, Fallopian tubes/Fallopian tube, Placenta, Bone marrow, Lymph nodes/Lymph node, Salivary glands/Salivary gland, Hippocampus, Amygdala',
  ] },
  { q: 'Constellations', tiers: [
    'Orion, Ursa Major/Great Bear/Big Dipper, Ursa Minor/Little Bear/Little Dipper, Scorpius/Scorpio, Leo, Taurus, Gemini, Cancer, Virgo, Libra, Sagittarius, Capricornus/Capricorn, Aquarius, Pisces, Aries, Cassiopeia',
    'Andromeda, Perseus, Pegasus, Cygnus/Swan, Lyra, Aquila, Draco, Hercules, Centaurus, Crux/Southern Cross, Canis Major, Canis Minor, Ophiuchus, Boötes, Auriga, Cepheus, Corona Borealis, Hydra, Lupus, Cetus, Eridanus, Carina, Phoenix',
    'Monoceros, Camelopardalis, Lynx, Leo Minor, Lacerta, Vulpecula, Sagitta, Delphinus, Equuleus, Triangulum, Pyxis, Antlia, Sextans, Crater, Corvus, Columba, Lepus, Puppis, Vela, Fornax, Sculptor, Caelum, Horologium, Reticulum, Dorado, Pictor, Volans, Mensa, Chamaeleon, Apus, Pavo, Indus, Tucana, Grus, Microscopium, Telescopium, Norma, Circinus, Triangulum Australe, Ara, Corona Australis, Octans, Musca, Piscis Austrinus, Canes Venatici, Coma Berenices, Serpens, Scutum',
  ] },
];
