// "Echoes through Scripture": Old and New Testament passages each vision draws on,
// quotes or fulfils. Text is the King James Version (public domain), matching the read-along.
// Each entry: [reference, Revelation verse it ties to, text, why it connects]
const NT = /^(Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude)\b/;
export const testament = (ref) => (NT.test(ref) ? "NT" : "OT");

export const XREFS = {
  "jesus": [
    ["Daniel 7:9", 14, "I beheld till the thrones were cast down, and the Ancient of days did sit, whose garment was white as snow, and the hair of his head like the pure wool.", "John sees in the risen Christ the white hair of Daniel's Ancient of Days: he shares the eternity of God."],
    ["Daniel 10:6", 15, "His body also was like the beryl, and his face as the appearance of lightning, and his eyes as lamps of fire, and his arms and his feet like in colour to polished brass.", "Eyes of fire and feet of brass come straight from Daniel's vision by the Tigris."],
    ["Matthew 17:2", 16, "And was transfigured before them: and his face did shine as the sun, and his raiment was white as the light.", "John had seen this face shine once before, on the mount of transfiguration."],
    ["Hebrews 4:12", 16, "For the word of God is quick, and powerful, and sharper than any twoedged sword.", "The sword from his mouth is his word, which judges and divides."],
  ],
  "throne-room": [
    ["Isaiah 6:1", 2, "I saw also the Lord sitting upon a throne, high and lifted up, and his train filled the temple.", "Like Isaiah, John is drawn first to the throne and the One who sits on it."],
    ["Ezekiel 1:26", 2, "And above the firmament that was over their heads was the likeness of a throne, as the appearance of a sapphire stone.", "Ezekiel's sapphire throne above the living creatures is the pattern of this room."],
    ["Ezekiel 1:28", 3, "As the appearance of the bow that is in the cloud in the day of rain, so was the appearance of the brightness round about.", "The rainbow round the throne recalls Ezekiel and the covenant sign given to Noah."],
    ["Exodus 19:16", 5, "There were thunders and lightnings, and a thick cloud upon the mount, and the voice of the trumpet exceeding loud.", "Sinai's thunder and lightning sound again from the throne."],
  ],
  "cherubim": [
    ["Ezekiel 1:10", 7, "They four had the face of a man, and the face of a lion, on the right side: and they four had the face of an ox on the left side; they four also had the face of an eagle.", "Lion, ox, man and eagle: the same four faces Ezekiel saw by the river Chebar."],
    ["Isaiah 6:2–3", 8, "Above it stood the seraphims: each one had six wings… And one cried unto another, and said, Holy, holy, holy, is the LORD of hosts.", "Six wings and the threefold \"Holy\" join the cherubim to Isaiah's seraphim."],
    ["Ezekiel 10:12", 8, "And their whole body, and their backs, and their hands, and their wings, and the wheels, were full of eyes round about.", "\"Full of eyes\": nothing escapes the sight of those who stand nearest God."],
  ],
  "scroll": [
    ["Ezekiel 2:9–10", 1, "And, lo, a roll of a book was therein; and he spread it before me; and it was written within and without.", "A scroll written on both sides was first handed to Ezekiel, full of lamentation and woe."],
    ["Daniel 12:4", 2, "But thou, O Daniel, shut up the words, and seal the book, even to the time of the end.", "What Daniel was told to seal, the Lamb is now worthy to open."],
    ["Isaiah 29:11", 3, "And the vision of all is become unto you as the words of a book that is sealed.", "A sealed book no one can read: the reason John weeps."],
  ],
  "lamb": [
    ["Isaiah 53:7", 6, "He is brought as a lamb to the slaughter, and as a sheep before her shearers is dumb, so he openeth not his mouth.", "The Lamb \"as it had been slain\" is Isaiah's suffering servant."],
    ["John 1:29", 6, "Behold the Lamb of God, which taketh away the sin of the world.", "John the Baptist's first title for Jesus becomes Revelation's main name for him."],
    ["Zechariah 4:10", 6, "Those seven; they are the eyes of the LORD, which run to and fro through the whole earth.", "The Lamb's seven eyes are Zechariah's seven eyes of the LORD."],
    ["Daniel 7:13", 7, "One like the Son of man came with the clouds of heaven, and came to the Ancient of days.", "The Lamb approaching the throne fulfils the Son of Man coming before the Ancient of Days."],
  ],
  "first-seal": [
    ["Zechariah 6:2–3", 2, "In the first chariot were red horses; and in the second chariot black horses; and in the third chariot white horses.", "Coloured horses sent through the earth come from Zechariah's night visions."],
    ["Matthew 24:5", 2, "For many shall come in my name, saying, I am Christ; and shall deceive many.", "Jesus' list of birth pains begins with conquering deceivers, just as the seals do."],
  ],
  "second-seal": [
    ["Matthew 24:6–7", 4, "And ye shall hear of wars and rumours of wars… For nation shall rise against nation, and kingdom against kingdom.", "The red horse takes peace from the earth, as Jesus foretold on the Mount of Olives."],
    ["Zechariah 1:8", 4, "I saw by night, and behold a man riding upon a red horse.", "Zechariah's red rider patrols the earth before judgment."],
  ],
  "third-seal": [
    ["Ezekiel 4:16", 6, "They shall eat bread by weight, and with care; and they shall drink water by measure.", "Food weighed out on scales is a picture of siege famine."],
    ["Leviticus 26:26", 5, "They shall deliver you your bread again by weight: and ye shall eat, and not be satisfied.", "Rationed bread was one of the covenant warnings."],
    ["Matthew 24:7", 5, "And there shall be famines, and pestilences, and earthquakes, in divers places.", "Famine follows war in Jesus' prophecy, as the black horse follows the red."],
  ],
  "fourth-seal": [
    ["Ezekiel 14:21", 8, "My four sore judgments upon Jerusalem, the sword, and the famine, and the noisome beast, and the pestilence.", "Sword, famine, plague and wild beasts: Ezekiel's four judgments, given to the pale rider."],
    ["Hosea 13:14", 8, "O death, I will be thy plagues; O grave, I will be thy destruction.", "Death and the grave ride here, but God has already promised to destroy them."],
    ["1 Corinthians 15:26", 8, "The last enemy that shall be destroyed is death.", "The pale rider's end comes in Revelation 20:14."],
  ],
  "fifth-seal": [
    ["Genesis 4:10", 10, "The voice of thy brother's blood crieth unto me from the ground.", "Since Abel, innocent blood has cried out to God for justice."],
    ["Leviticus 4:7", 9, "And shall pour all the blood of the bullock at the bottom of the altar.", "Souls \"under the altar\": the martyrs' lives poured out like sacrificial blood."],
    ["Psalm 79:10", 10, "Let him be known among the heathen in our sight by the revenging of the blood of thy servants which is shed.", "The martyrs' \"How long?\" echoes the psalmist's prayer."],
    ["Zechariah 1:12", 10, "O LORD of hosts, how long wilt thou not have mercy on Jerusalem?", "Another \"how long\" asked in heaven and answered with comfort."],
  ],
  "sixth-seal": [
    ["Joel 2:31", 12, "The sun shall be turned into darkness, and the moon into blood, before the great and the terrible day of the LORD come.", "Joel's signs of the Day of the LORD appear word for word."],
    ["Isaiah 34:4", 14, "And the heavens shall be rolled together as a scroll: and all their host shall fall down… as a falling fig from the fig tree.", "Falling stars like figs and the sky rolled up like a scroll both come from Isaiah 34."],
    ["Hosea 10:8", 16, "And they shall say to the mountains, Cover us; and to the hills, Fall on us.", "The terrified cry of the kings is Hosea's."],
    ["Luke 23:30", 16, "Then shall they begin to say to the mountains, Fall on us; and to the hills, Cover us.", "Jesus quoted the same cry on his way to the cross."],
    ["Isaiah 2:19", 15, "And they shall go into the holes of the rocks, and into the caves of the earth, for fear of the LORD.", "Hiding in caves from the face of God is Isaiah's picture of the proud brought low."],
  ],
  "multitude": [
    ["Genesis 15:5", 9, "Look now toward heaven, and tell the stars, if thou be able to number them… So shall thy seed be.", "A multitude \"no man could number\": God's promise to Abraham kept."],
    ["Isaiah 49:10", 16, "They shall not hunger nor thirst; neither shall the heat nor sun smite them.", "Verse 16 quotes Isaiah's promise to the exiles coming home."],
    ["Psalm 23:1–2", 17, "The LORD is my shepherd; I shall not want… he leadeth me beside the still waters.", "The Lamb becomes the Shepherd, leading to living fountains."],
    ["Isaiah 25:8", 17, "He will swallow up death in victory; and the Lord GOD will wipe away tears from off all faces.", "\"God shall wipe away all tears\" comes from Isaiah's feast on the mountain."],
    ["John 10:11", 17, "I am the good shepherd: the good shepherd giveth his life for the sheep.", "The shepherd who feeds them is the one who died for them."],
  ],
  "seventh-seal": [
    ["Habakkuk 2:20", 1, "But the LORD is in his holy temple: let all the earth keep silence before him.", "The half hour of silence in heaven is awe before God acts."],
    ["Joshua 6:4", 2, "And seven priests shall bear before the ark seven trumpets of rams' horns.", "Seven trumpets brought down Jericho, and seven more now announce judgment."],
    ["Psalm 141:2", 4, "Let my prayer be set forth before thee as incense.", "The saints' prayers rise with the incense, as the psalmist asked."],
    ["Leviticus 16:12", 5, "And he shall take a censer full of burning coals of fire from off the altar before the LORD.", "The censer of the Day of Atonement is now cast to the earth in judgment."],
  ],
  "first-trumpet": [
    ["Exodus 9:23–24", 7, "And the LORD sent thunder and hail, and the fire ran along upon the ground… so there was hail, and fire mingled with the hail.", "The trumpets replay the plagues of Egypt; the first is the seventh plague, hail and fire."],
    ["Joel 2:30", 7, "Blood, and fire, and pillars of smoke.", "Joel's wonders of the last days."],
  ],
  "second-trumpet": [
    ["Exodus 7:20", 8, "And all the waters that were in the river were turned to blood.", "The first plague on the Nile returns, now on the sea."],
    ["Jeremiah 51:25", 8, "And roll thee down from the rocks, and will make thee a burnt mountain.", "Babylon is called a \"burnt mountain\": a great mountain burning with fire, cast into the sea."],
  ],
  "third-trumpet": [
    ["Isaiah 14:12", 10, "How art thou fallen from heaven, O Lucifer, son of the morning!", "A great star falling from heaven echoes the taunt against the king of Babylon."],
    ["Jeremiah 9:15", 11, "Behold, I will feed them, even this people, with wormwood, and give them water of gall to drink.", "Wormwood was the bitter cup of judgment for idolatry."],
    ["Exodus 15:23", 11, "They could not drink of the waters of Marah, for they were bitter.", "At Marah God made bitter water sweet. Here sweet water turns bitter."],
  ],
  "fourth-trumpet": [
    ["Exodus 10:22", 12, "And there was a thick darkness in all the land of Egypt three days.", "The ninth plague: darkness over the land."],
    ["Amos 8:9", 12, "I will cause the sun to go down at noon, and I will darken the earth in the clear day.", "Darkness at noon is the prophets' sign of the day of the LORD."],
    ["Isaiah 13:10", 12, "The sun shall be darkened in his going forth, and the moon shall not cause her light to shine.", "A third of sun, moon and stars darkened, as Isaiah foretold."],
  ],
  "locusts": [
    ["Exodus 10:14–15", 3, "And the locusts went up over all the land of Egypt… so that the land was darkened.", "The eighth plague, now risen from the pit itself."],
    ["Joel 2:4", 7, "The appearance of them is as the appearance of horses; and as horsemen, so shall they run.", "Locusts \"like unto horses prepared unto battle\": Joel's army of the LORD."],
    ["Joel 1:6", 8, "Whose teeth are the teeth of a lion.", "Lion's teeth: another detail from Joel's locust plague."],
    ["Job 26:6", 11, "Hell is naked before him, and destruction hath no covering.", "\"Destruction\" here is Abaddon in Hebrew, the name of the locusts' king."],
    ["Luke 10:19", 5, "Behold, I give unto you power to tread on serpents and scorpions… and nothing shall by any means hurt you.", "Scorpion power that cannot touch those sealed by God."],
  ],
  "sixth-trumpet": [
    ["Genesis 15:18", 14, "From the river of Egypt unto the great river, the river Euphrates.", "The Euphrates was the far border of the promised land, where Israel's invaders came from."],
    ["Psalm 115:4–5", 20, "Their idols are silver and gold, the work of men's hands. They have mouths, but they speak not: eyes have they, but they see not.", "The unrepentant still worship idols that cannot see, hear or walk."],
    ["Daniel 5:23", 20, "Thou hast praised the gods of silver, and gold, of brass, iron, wood, and stone, which see not, nor hear, nor know.", "Belshazzar's sin on the night Babylon fell."],
  ],
  "seventh-trumpet": [
    ["Exodus 15:18", 15, "The LORD shall reign for ever and ever.", "Moses' song by the sea ends with the same shout heard in heaven."],
    ["Daniel 2:44", 15, "The God of heaven set up a kingdom, which shall never be destroyed.", "The stone kingdom fills the earth: the kingdoms of this world become his."],
    ["Daniel 7:14", 15, "His dominion is an everlasting dominion, which shall not pass away.", "The Son of Man receives the everlasting kingdom."],
    ["Psalm 2:1–2", 18, "Why do the heathen rage… The kings of the earth set themselves… against the LORD, and against his anointed.", "\"The nations were angry\": Psalm 2 is fulfilled."],
  ],
  "temple-opened": [
    ["Exodus 25:22", 19, "And there I will meet with thee, and I will commune with thee from above the mercy seat.", "The ark was where God met his people. Now it is seen in heaven."],
    ["Hebrews 9:4", 19, "The ark of the covenant overlaid round about with gold.", "The earthly ark was a copy. Here is the true one in the heavenly temple."],
    ["Exodus 19:16", 19, "There were thunders and lightnings, and a thick cloud upon the mount.", "Sinai's storm attends the ark of the covenant."],
  ],
  "the-woman": [
    ["Genesis 37:9", 1, "Behold, the sun and the moon and the eleven stars made obeisance to me.", "Sun, moon and stars: Joseph's dream of Israel's family. The woman is the people of God."],
    ["Genesis 3:15", 1, "And I will put enmity between thee and the woman, and between thy seed and her seed.", "The first promise: the woman's seed against the serpent, about to play out in heaven."],
    ["Micah 4:10", 2, "Be in pain, and labour to bring forth, O daughter of Zion, like a woman in travail.", "Zion in birth pangs before her deliverance."],
    ["Isaiah 66:7", 2, "Before her pain came, she was delivered of a man child.", "Zion's man child, the Messiah born of Israel."],
  ],
  "the-dragon": [
    ["Daniel 7:7", 3, "A fourth beast, dreadful and terrible… and it had ten horns.", "The dragon's ten horns link it to Daniel's fourth kingdom."],
    ["Isaiah 27:1", 3, "The LORD… shall punish leviathan the piercing serpent… and he shall slay the dragon that is in the sea.", "The great dragon is the ancient sea monster God has promised to slay."],
    ["Daniel 8:10", 4, "And it cast down some of the host and of the stars to the ground, and stamped upon them.", "Casting stars to the earth: the little horn's pride in Daniel 8."],
    ["Matthew 2:16", 4, "Herod… slew all the children that were in Bethlehem.", "On earth, the dragon waiting to devour the child looked like Herod's massacre."],
  ],
  "war-in-heaven": [
    ["Daniel 10:13", 7, "Michael, one of the chief princes, came to help me.", "Michael fought unseen battles in Daniel's day too."],
    ["Daniel 12:1", 7, "And at that time shall Michael stand up, the great prince which standeth for the children of thy people.", "Michael stands up for God's people at the time of the end."],
    ["Genesis 3:1", 9, "Now the serpent was more subtil than any beast of the field.", "\"That old serpent\": the dragon is the tempter of Eden."],
    ["Luke 10:18", 9, "I beheld Satan as lightning fall from heaven.", "Jesus saw this fall when his disciples drove out demons in his name."],
  ],
  "beast-sea": [
    ["Daniel 7:3", 1, "And four great beasts came up from the sea, diverse one from another.", "The beast rises from the same sea as Daniel's four empires."],
    ["Daniel 7:4–6", 2, "The first was like a lion… a second, like to a bear… another, like a leopard.", "Leopard, bear and lion: John's beast combines all of Daniel's beasts in one."],
    ["2 Thessalonians 2:9", 3, "Whose coming is after the working of Satan with all power and signs and lying wonders.", "Paul's \"man of sin\" is likewise empowered by Satan."],
  ],
  "beast-earth": [
    ["Matthew 7:15", 11, "Beware of false prophets, which come to you in sheep's clothing, but inwardly they are ravening wolves.", "Horns like a lamb, voice of a dragon: the false prophet in sheep's clothing."],
    ["1 Kings 18:38", 13, "Then the fire of the LORD fell, and consumed the burnt sacrifice.", "Calling fire from heaven fakes Elijah's sign on Carmel."],
    ["Matthew 24:24", 13, "For there shall arise false Christs, and false prophets, and shall shew great signs and wonders.", "Jesus warned of exactly these deceiving wonders."],
    ["Daniel 3:5", 14, "Ye fall down and worship the golden image that Nebuchadnezzar the king hath set up.", "An image all must worship, on pain of death: Babylon's golden statue again."],
  ],
  "lamb-zion": [
    ["Psalm 2:6", 1, "Yet have I set my king upon my holy hill of Zion.", "The Lamb stands where God set his king."],
    ["Ezekiel 9:4", 1, "Set a mark upon the foreheads of the men that sigh and that cry.", "God marks his own on the forehead before judgment."],
    ["Psalm 96:1", 3, "O sing unto the LORD a new song: sing unto the LORD, all the earth.", "The redeemed sing the new song the psalms called for."],
    ["Zephaniah 3:13", 5, "The remnant of Israel shall not do iniquity, nor speak lies; neither shall a deceitful tongue be found in their mouth.", "\"In their mouth was found no guile\": Zephaniah's purified remnant."],
    ["Hebrews 12:22", 1, "But ye are come unto mount Sion, and unto the city of the living God, the heavenly Jerusalem.", "The heavenly Zion believers already belong to."],
  ],
  "seven-bowls": [
    ["Leviticus 26:21", 1, "I will bring seven times more plagues upon you according to your sins.", "Seven last plagues: the covenant's sevenfold warning."],
    ["Exodus 11:1", 1, "Yet will I bring one plague more upon Pharaoh, and upon Egypt.", "Like Egypt's last plague, these finish God's wrath."],
  ],
  "scene-heaven": [
    ["Exodus 15:1", 3, "Then sang Moses and the children of Israel this song unto the LORD… for he hath triumphed gloriously.", "By a sea of glass, the victors sing the song of Moses, as Israel did beside the Red Sea."],
    ["Psalm 145:17", 3, "The LORD is righteous in all his ways, and holy in all his works.", "\"Just and true are thy ways.\""],
    ["Jeremiah 10:7", 4, "Who would not fear thee, O King of nations?", "\"Who shall not fear thee, O Lord?\" is Jeremiah's question."],
    ["Psalm 86:9", 4, "All nations whom thou hast made shall come and worship before thee, O Lord; and shall glorify thy name.", "All nations coming to worship."],
  ],
  "first-bowl": [
    ["Exodus 9:10", 2, "And it became a boil breaking forth with blains upon man, and upon beast.", "The sixth plague of Egypt, the boils, falls on those who bear the mark."],
    ["Deuteronomy 28:35", 2, "The LORD shall smite thee in the knees, and in the legs, with a sore botch that cannot be healed.", "Incurable sores were the covenant curse."],
  ],
  "second-bowl": [
    ["Exodus 7:21", 3, "And the fish that was in the river died; and the river stank.", "Waters turned to blood, and everything in them dies."],
  ],
  "third-bowl": [
    ["Psalm 78:44", 4, "And had turned their rivers into blood; and their floods, that they could not drink.", "The psalmist remembers the Nile turned to blood."],
    ["Matthew 23:35", 6, "That upon you may come all the righteous blood shed upon the earth.", "\"They have shed the blood of saints\": blood given for blood shed."],
    ["Psalm 119:137", 7, "Righteous art thou, O LORD, and upright are thy judgments.", "The altar answers with the psalmist's words."],
  ],
  "fourth-bowl": [
    ["Malachi 4:1", 8, "For, behold, the day cometh, that shall burn as an oven.", "The day that burns like a furnace."],
    ["Isaiah 24:6", 9, "Therefore the inhabitants of the earth are burned, and few men left.", "Men scorched with fire."],
    ["Psalm 121:6", 8, "The sun shall not smite thee by day, nor the moon by night.", "The same sun that scorches the rebellious is promised never to strike God's own (Rev 7:16)."],
  ],
  "fifth-bowl": [
    ["Exodus 10:22–23", 10, "There was a thick darkness in all the land of Egypt three days… but all the children of Israel had light in their dwellings.", "Darkness on the beast's kingdom, as on Pharaoh's."],
    ["Isaiah 8:21–22", 11, "They shall fret themselves, and curse their king and their God, and look upward… and they shall be driven to darkness.", "In darkness and pain they curse God and do not repent."],
    ["Matthew 8:12", 10, "Cast out into outer darkness: there shall be weeping and gnashing of teeth.", "\"They gnawed their tongues for pain.\""],
  ],
  "sixth-bowl": [
    ["Isaiah 11:15", 12, "With his mighty wind shall he shake his hand over the river… and make men go over dryshod.", "A river dried up to open a way, as at the Red Sea and the Jordan."],
    ["Jeremiah 50:38", 12, "A drought is upon her waters; and they shall be dried up.", "Ancient Babylon fell after the Euphrates was turned aside."],
    ["Exodus 8:6", 13, "And the frogs came up, and covered the land of Egypt.", "Unclean spirits like frogs: the second plague of Egypt."],
    ["1 Thessalonians 5:2", 15, "The day of the Lord so cometh as a thief in the night.", "\"Behold, I come as a thief\": Jesus' own warning, repeated by Paul."],
    ["Judges 5:19", 16, "Then fought the kings of Canaan in Taanach by the waters of Megiddo.", "Megiddo, the old battlefield where kings fell: Har-Megiddo, Armageddon."],
  ],
  "the-scarlet": [
    ["Jeremiah 51:7", 4, "Babylon hath been a golden cup in the LORD's hand, that made all the earth drunken.", "The golden cup of Babylon in Jeremiah's oracle."],
    ["Nahum 3:4", 5, "The wellfavoured harlot, the mistress of witchcrafts, that selleth nations through her whoredoms.", "Nineveh pictured as the seductive harlot of the nations."],
    ["Daniel 7:24", 3, "And the ten horns out of this kingdom are ten kings that shall arise.", "The ten horns she rides on are kings."],
    ["Matthew 23:37", 6, "O Jerusalem, Jerusalem, thou that killest the prophets, and stonest them which are sent unto thee.", "Every city that kills God's messengers is drunk with the blood of saints."],
  ],
  "christ-conqueror": [
    ["John 1:1", 13, "In the beginning was the Word, and the Word was with God, and the Word was God.", "\"His name is called The Word of God.\""],
    ["Isaiah 63:2–3", 13, "Wherefore art thou red in thine apparel… I have trodden the winepress alone.", "A robe dipped in blood and the winepress of wrath come from Isaiah's warrior from Edom."],
    ["Isaiah 11:4", 15, "He shall smite the earth with the rod of his mouth, and with the breath of his lips shall he slay the wicked.", "The sword from his mouth: the Messiah's word strikes the earth."],
    ["Psalm 2:9", 15, "Thou shalt break them with a rod of iron; thou shalt dash them in pieces like a potter's vessel.", "Ruling with a rod of iron, as promised to the Son in Psalm 2."],
    ["Deuteronomy 10:17", 16, "For the LORD your God is God of gods, and Lord of lords.", "King of kings and Lord of lords: the name Moses gave God belongs to Jesus."],
  ],
  "satan-bound": [
    ["Genesis 3:15", 2, "It shall bruise thy head, and thou shalt bruise his heel.", "The first promise against the serpent moves toward its end."],
    ["Matthew 12:29", 2, "How can one enter into a strong man's house, and spoil his goods, except he first bind the strong man?", "Jesus spoke of binding the strong man."],
    ["Isaiah 24:21–22", 3, "And they shall be gathered together, as prisoners are gathered in the pit, and shall be shut up in the prison.", "Powers shut in a pit \"after many days\" to be punished."],
    ["Jude 1:6", 1, "He hath reserved in everlasting chains under darkness unto the judgment of the great day.", "Chains and darkness held ready for fallen angels."],
  ],
  "lake-of-fire": [
    ["Genesis 19:24", 10, "Then the LORD rained upon Sodom and upon Gomorrah brimstone and fire from the LORD out of heaven.", "Fire and brimstone: the judgment of Sodom made permanent."],
    ["Matthew 25:41", 10, "Depart from me, ye cursed, into everlasting fire, prepared for the devil and his angels.", "Jesus said the fire was prepared first for the devil."],
    ["Isaiah 66:24", 10, "For their worm shall not die, neither shall their fire be quenched.", "\"For ever and ever\": Isaiah's undying fire, the last verse of his book."],
  ],
  "final-judgement": [
    ["Daniel 7:9–10", 12, "Thousand thousands ministered unto him… the judgment was set, and the books were opened.", "The same courtroom Daniel saw: throne, multitudes, open books."],
    ["Matthew 25:31–32", 11, "Then shall he sit upon the throne of his glory: and before him shall be gathered all nations.", "Jesus described himself on the throne of judgment."],
    ["2 Peter 3:10", 11, "The heavens shall pass away with a great noise.", "Earth and heaven flee from his face."],
    ["Ecclesiastes 12:14", 12, "For God shall bring every work into judgment, with every secret thing, whether it be good, or whether it be evil.", "Judged \"according to their works\"."],
    ["Exodus 32:33", 12, "Whosoever hath sinned against me, him will I blot out of my book.", "The book of life, already known to Moses."],
  ],
  "lake-of-fire-2": [
    ["Daniel 12:2", 13, "And many of them that sleep in the dust of the earth shall awake, some to everlasting life, and some to shame and everlasting contempt.", "The resurrection of all the dead to judgment."],
    ["John 5:28–29", 13, "All that are in the graves shall hear his voice, and shall come forth.", "Jesus promised that sea, death and the grave would give up their dead."],
    ["1 Corinthians 15:55", 14, "O death, where is thy sting? O grave, where is thy victory?", "Death and hell are themselves thrown away."],
    ["Luke 10:20", 15, "But rather rejoice, because your names are written in heaven.", "The book of life is the only shelter that matters."],
  ],
  "new-jerusalem": [
    ["Ezekiel 40:2", 10, "In the visions of God brought he me into the land of Israel, and set me upon a very high mountain.", "Carried to a high mountain to see the city, as Ezekiel was."],
    ["Hebrews 11:10", 10, "For he looked for a city which hath foundations, whose builder and maker is God.", "The city Abraham looked for comes down out of heaven."],
    ["Ezekiel 48:31", 12, "Three gates northward; one gate of Reuben, one gate of Judah, one gate of Levi.", "Twelve gates named for Israel's tribes, from Ezekiel's city plan."],
    ["Ephesians 2:20", 14, "Built upon the foundation of the apostles and prophets, Jesus Christ himself being the chief corner stone.", "Twelve foundations bearing the apostles' names."],
    ["Isaiah 54:11–12", 19, "I will lay thy stones with fair colours, and lay thy foundations with sapphires… and thy gates of carbuncles.", "Jewelled foundations and gates: Isaiah's rebuilt Zion."],
    ["Exodus 28:17", 19, "And thou shalt set in it settings of stones, even four rows of stones.", "The twelve stones echo the high priest's breastplate. The whole city is now priestly."],
  ],
  "streets-of-heaven": [
    ["Genesis 2:9–10", 2, "The tree of life also in the midst of the garden… And a river went out of Eden to water the garden.", "Eden returns: the river and the tree of life, open again."],
    ["Ezekiel 47:12", 2, "And the fruit thereof shall be for meat, and the leaf thereof for medicine.", "Trees bearing monthly fruit, leaves for healing: Ezekiel's temple river."],
    ["Psalm 46:4", 1, "There is a river, the streams whereof shall make glad the city of God.", "The river that gladdens the city of God."],
    ["Exodus 33:20", 4, "Thou canst not see my face: for there shall no man see me, and live.", "What was denied even to Moses is given here: \"they shall see his face.\""],
    ["Matthew 5:8", 4, "Blessed are the pure in heart: for they shall see God.", "Jesus' beatitude is fulfilled."],
    ["Isaiah 60:19", 5, "But the LORD shall be unto thee an everlasting light, and thy God thy glory.", "No sun, no candle: God himself is their light."],
  ],
};
