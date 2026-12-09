const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const DiscoverySettingOption = require("../models/DiscoverySettingOption");
const IceBreakerSet = require("../models/IceBreakerSet");

dotenv.config();

const IceBreakerSetSeeder = async () => {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing ice breaker sets
    await IceBreakerSet.deleteMany();
    console.log("🧹 Cleared previous ice breaker set data");

    // Fetch all discovery setting options to create a map
    const discoveryOptions = await DiscoverySettingOption.find();
    const optionMap = discoveryOptions.reduce((map, opt) => {
      map[`${opt.category}:${opt.option}`] = opt._id;
      return map;
    }, {});

    // Define ice breaker sets to seed
    const iceBreakerSets = [
      {
        set: "Getting to Know Your Vibe",
        questions: [
          {
            category: "openTo",
            question: "What’s the perfect setup for your ideal date night?",
            options: [
              { option: "Just the two of us, sharing a cozy, intimate evening", optionReferralId: optionMap["openTo:Monogamy"] },
              { option: "A lively group vibe with lots of new connections", optionReferralId: optionMap["openTo:Polyamory"] },
              { option: "A spontaneous adventure, open to whatever happens", optionReferralId: optionMap["openTo:Open to anything"] },
            ],
          },
          {
            category: "languages",
            question: "If you could flirt in any language, which would you choose?",
            options: [
              { option: "English, because it’s smooth and universal", optionReferralId: optionMap["languages:English"] },
              { option: "Spanish, for that fiery, romantic spark", optionReferralId: optionMap["languages:Spanish"] },
              { option: "Hindi, to add a warm, cultural charm", optionReferralId: optionMap["languages:Hindi"] },
              { option: "French, for a touch of chic romance", optionReferralId: optionMap["languages:French"] },
            ],
          },
          {
            category: "familyPlans",
            question: "If your future was a family photo, who’s in the frame?",
            options: [
              { option: "A big, happy crew with kids stealing the show", optionReferralId: optionMap["familyPlans:Wants kids"] },
              { option: "Just me or me and a partner, keeping it simple", optionReferralId: optionMap["familyPlans:Doesn't want kids"] },
              { option: "Still figuring out who’s in the picture—open to ideas", optionReferralId: optionMap["familyPlans:Not sure yet"] },
            ],
          },
          {
            category: "loveStyle",
            question: "What’s the one thing that makes you feel totally adored?",
            options: [
              { option: "A warm hug or touch that says it all", optionReferralId: optionMap["loveStyle:Physical touch"] },
              { option: "Sweet words that lift your spirits", optionReferralId: optionMap["loveStyle:Words of affirmation"] },
              { option: "Someone doing a kind favor just for you", optionReferralId: optionMap["loveStyle:Acts of service"] },
              { option: "Quality time where it’s just you two, vibing", optionReferralId: optionMap["loveStyle:Quality time"] },
            ],
          },
          {
            category: "pets",
            question: "If you brought a pet to a date, who’s stealing the spotlight?",
            options: [
              { option: "My dog, ready to charm with endless energy", optionReferralId: optionMap["pets:Has dogs"] },
              { option: "My cat, bringing all the cool, cuddly vibes", optionReferralId: optionMap["pets:Has cats"] },
              { option: "No pets for me—I’m the star of this date", optionReferralId: optionMap["pets:Not a pet person"] },
            ],
          },
          {
            category: "drinking",
            question: "What’s your go-to drink for a chill evening out?",
            options: [
              { option: "A refreshing mocktail to keep things clear", optionReferralId: optionMap["drinking:Never"] },
              { option: "A beer or wine to match the social mood", optionReferralId: optionMap["drinking:Socially"] },
              { option: "I skip drinks and just enjoy the moment", optionReferralId: optionMap["drinking:Prefer not to say"] },
            ],
          },
          {
            category: "smoking",
            question: "If you’re at a bonfire hangout, what’s your smoking vibe?",
            options: [
              { option: "I’m all about the fresh air, no smoke here", optionReferralId: optionMap["smoking:Never"] },
              { option: "A rare puff if the mood feels right", optionReferralId: optionMap["smoking:Occasionally"] },
              { option: "I’m working on leaving smoking behind for good", optionReferralId: optionMap["smoking:Trying to quit"] },
            ],
          },
        ],
      },
      {
        set: "Digging a Little Deeper",
        questions: [
          {
            category: "openTo",
            question: "What’s the relationship rhythm you’re dancing to?",
            options: [
              { option: "A steady, one-on-one beat with a single partner", optionReferralId: optionMap["openTo:Monogamy"] },
              { option: "A free-spirited dance with multiple connections", optionReferralId: optionMap["openTo:Ethical non-monogamy"] },
              { option: "An open rhythm, ready for any tempo", optionReferralId: optionMap["openTo:Exploring"] },
            ],
          },
          {
            category: "languages",
            question: "If you wrote a love song, what language would it be in?",
            options: [
              { option: "Mandarin, for a deep, soulful melody", optionReferralId: optionMap["languages:Mandarin"] },
              { option: "Arabic, to weave poetic, heartfelt lyrics", optionReferralId: optionMap["languages:Arabic"] },
              { option: "Portuguese, for a warm, flowing vibe", optionReferralId: optionMap["languages:Portuguese"] },
            ],
          },
          {
            category: "familyPlans",
            question: "If life’s a board game, what’s your family strategy?",
            options: [
              { option: "Building a big team with kids in the mix", optionReferralId: optionMap["familyPlans:Wants kids"] },
              { option: "Keeping the game small, just me or us two", optionReferralId: optionMap["familyPlans:Doesn't want kids"] },
              { option: "Still deciding my next move—open to options", optionReferralId: optionMap["familyPlans:Open to kids"] },
            ],
          },
          {
            category: "loveStyle",
            question: "What’s the little thing that makes your heart skip a beat?",
            options: [
              { option: "A thoughtful gift that shows they really get you", optionReferralId: optionMap["loveStyle:Receiving gifts"] },
              { option: "Someone helping out with a kind gesture", optionReferralId: optionMap["loveStyle:Acts of service"] },
              { option: "Just hanging out together, fully in the moment", optionReferralId: optionMap["loveStyle:Quality time"] },
            ],
          },
          {
            category: "pets",
            question: "If your pet planned your date, what’s the vibe?",
            options: [
              { option: "My dog picks an active, playful adventure", optionReferralId: optionMap["pets:Has dogs"] },
              { option: "My cat chooses a cozy, relaxed hangout", optionReferralId: optionMap["pets:Has cats"] },
              { option: "No pets, so I’m setting the date mood myself", optionReferralId: optionMap["pets:Allergic to pets"] },
            ],
          },
          {
            category: "drinking",
            question: "If you’re toasting a great date, what’s in your glass?",
            options: [
              { option: "A non-alcoholic sparkler to keep things fresh", optionReferralId: optionMap["drinking:Never"] },
              { option: "A cocktail to match the party energy", optionReferralId: optionMap["drinking:Occasionally"] },
              { option: "I’d rather toast with a big smile instead", optionReferralId: optionMap["drinking:Prefer not to say"] },
            ],
          },
          {
            category: "smoking",
            question: "At a rooftop party, what’s your smoking style?",
            options: [
              { option: "I’m keeping it smoke-free, enjoying the breeze", optionReferralId: optionMap["smoking:Never"] },
              { option: "A rare puff if the vibe calls for it", optionReferralId: optionMap["smoking:Social smoker"] },
              { option: "I’m trying to quit and sticking to the fresh air", optionReferralId: optionMap["smoking:Trying to quit"] },
            ],
          },
        ],
      },
      {
        set: "Fun and Flirty Finale",
        questions: [
          {
            category: "openTo",
            question: "If your love life was a party, what’s the guest list like?",
            options: [
              { option: "An intimate gathering with just one special person", optionReferralId: optionMap["openTo:Monogamy"] },
              { option: "A lively bash with multiple connections", optionReferralId: optionMap["openTo:Polyamory"] },
              { option: "An open-invite party, ready for anyone fun", optionReferralId: optionMap["openTo:Open to anything"] },
            ],
          },
          {
            category: "languages",
            question: "If you could say “I like you” in any language, which would it be?",
            options: [
              { option: "German, for a direct and heartfelt confession", optionReferralId: optionMap["languages:German"] },
              { option: "Arabic, to make it poetic and dreamy", optionReferralId: optionMap["languages:Arabic"] },
              { option: "Mandarin, for a meaningful, soulful touch", optionReferralId: optionMap["languages:Mandarin"] },
            ],
          },
          {
            category: "familyPlans",
            question: "If your future was a movie cast, who’s in the family scene?",
            options: [
              { option: "A big ensemble with kids stealing the spotlight", optionReferralId: optionMap["familyPlans:Wants kids"] },
              { option: "A solo or duo act, keeping it tight-knit", optionReferralId: optionMap["familyPlans:Doesn't want kids"] },
              { option: "Still auditioning for the family roles—open to ideas", optionReferralId: optionMap["familyPlans:Not sure yet"] },
            ],
          },
          {
            category: "loveStyle",
            question: "What’s the quickest way to make you feel super connected?",
            options: [
              { option: "A warm, cozy cuddle that feels just right", optionReferralId: optionMap["loveStyle:Physical touch"] },
              { option: "A sweet compliment that lights up your day", optionReferralId: optionMap["loveStyle:Words of affirmation"] },
              { option: "Someone doing something thoughtful just for you", optionReferralId: optionMap["loveStyle:Acts of service"] },
            ],
          },
          {
            category: "pets",
            question: "If you and a pet were a date-night duo, who’s your partner?",
            options: [
              { option: "My dog, bringing all the fun and loyalty", optionReferralId: optionMap["pets:Has dogs"] },
              { option: "My cat, adding a chill, cuddly vibe", optionReferralId: optionMap["pets:Has cats"] },
              { option: "No pets, just me stealing the show", optionReferralId: optionMap["pets:Not a pet person"] },
            ],
          },
          {
            category: "drinking",
            question: "What’s your drink pick for a flirty night out?",
            options: [
              { option: "A crisp, non-alcoholic drink to stay sharp", optionReferralId: optionMap["drinking:Never"] },
              { option: "A fun cocktail to match the playful mood", optionReferralId: optionMap["drinking:Socially"] },
              { option: "I skip drinks and let the conversation sparkle", optionReferralId: optionMap["drinking:Prefer not to say"] },
            ],
          },
          {
            category: "smoking",
            question: "If you’re chilling at a date spot, what’s your smoking scene?",
            options: [
              { option: "No smoke for me—I’m all about the clear vibes", optionReferralId: optionMap["smoking:Never"] },
              { option: "A rare puff if the moment feels right", optionReferralId: optionMap["smoking:Occasionally"] },
              { option: "I’m kicking the habit and keeping it fresh", optionReferralId: optionMap["smoking:Trying to quit"] },
            ],
          },
        ],
      },
    ];

    // Validate that all optionReferralIds were found
    iceBreakerSets.forEach((set, setIndex) => {
      set.questions.forEach((question, questionIndex) => {
        question.options.forEach((option, optionIndex) => {
          if (!option.optionReferralId) {
            throw new Error(
              `Missing optionReferralId for option "${option.option}" in category "${question.category}" (set ${setIndex + 1}, question ${questionIndex + 1}, option ${optionIndex + 1})`
            );
          }
        });
      });
    });

    // Insert ice breaker sets
    const createdSets = await IceBreakerSet.create(iceBreakerSets);
    console.log(`✅ Successfully seeded ${createdSets.length} ice breaker sets`);

    console.log("✨ Ice breaker set seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("❌ Error seeding ice breaker sets:", error.message);
    process.exit(1); // Exit with error code
  }
};

// Execute seeder if run directly
if (require.main === module) {
  IceBreakerSetSeeder();
}

module.exports = IceBreakerSetSeeder;