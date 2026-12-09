const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');
const User = require('../models/User');
const Role = require('../models/Role');
const Gender = require('../models/Gender');
const MaritalStatus = require('../models/MaritalStatus');
const Religion = require('../models/Religion');
const DiscoverySetting = require('../models/DiscoverySetting');
const DiscoverySettingOption = require('../models/DiscoverySettingOption');
const StripePlan = require('../models/StripePlan');
const Subscription = require('../models/Subscription');
const connectToDatabase = require("../config/db");


// Mock utility functions (replace with actual implementations)
const generateAccessToken = (user) => `access_${user._id}_${faker.string.uuid()}`;
const generateRefreshToken = (user) => `refresh_${user._id}_${faker.string.uuid()}`;
const isProfileComplete = () => false; // Assume incomplete for seeding
const getIncompleteProfileStep = () => 'basicInfo'; // Default step
const getProfileCompletionPercentage = () => 0; // Default percentage

async function seedReferenceData() {
  // Seed Customer role
  const existingCustomerRole = await Role.findOne({ name: 'Customer' });
  let customerRole;
  if (!existingCustomerRole) {
    customerRole = await Role.create({ name: 'Customer' });
    console.log('Customer role seeded');
  } else {
    customerRole = existingCustomerRole;
  }

  // Seed free StripePlan
  const existingFreePlan = await StripePlan.findOne({ price: 0 });
  let freePlan;
  if (!existingFreePlan) {
    // freePlan = await StripePlan.create({ price: 0, name: 'Free Plan' });
    console.log('Free StripePlan Not Existed');
  } else {
    freePlan = existingFreePlan;
  }

  return { customerRole, freePlan };
}

async function checkDiscoverySettingOptions() {
  const categories = [
    'lookingFor',
    'openTo',
    'languages',
    'familyPlans',
    'loveStyle',
    'pets',
    'drinking',
    'smoking',
  ];

  for (const category of categories) {
    const existingOptions = await DiscoverySettingOption.find({ category });
    if (!existingOptions.length) {
      throw new Error(`No DiscoverySettingOption found for category: ${category}. Please seed options first.`);
    }
  }
}

async function seedUsers(numUsers = 10) {
  try {
    // Connect to MongoDB (update connection string as needed)
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Seed reference data (Customer role, free StripePlan)
    const { customerRole, freePlan } = await seedReferenceData();

    // Check for existing DiscoverySettingOptions
    await checkDiscoverySettingOptions();

    // Fetch reference data
    const malegenders = await Gender.find({name:'Male'});
    const femalegenders = await Gender.find({name:'Female'});
    const genders = await Gender.find({name:'Female'});


    const maritalStatuses = await MaritalStatus.find();
    const religions = await Religion.find();
    const discoveryOptions = await DiscoverySettingOption.find();

    if (!genders.length || !maritalStatuses.length || !religions.length || !discoveryOptions.length) {
      throw new Error('Please seed Genders, MaritalStatuses, Religions, and DiscoverySettingOptions first');
    }

    // Organize discovery options by category for ID mapping
    const optionsByCategory = {
      lookingFor: discoveryOptions.filter(opt => opt.category === 'lookingFor').map(opt => opt._id),
      openTo: discoveryOptions.filter(opt => opt.category === 'openTo').map(opt => opt._id),
      languages: discoveryOptions.filter(opt => opt.category === 'languages').map(opt => opt._id),
      familyPlans: discoveryOptions.filter(opt => opt.category === 'familyPlans').map(opt => opt._id),
      loveStyle: discoveryOptions.filter(opt => opt.category === 'loveStyle').map(opt => opt._id),
      pets: discoveryOptions.filter(opt => opt.category === 'pets').map(opt => opt._id),
      drinking: discoveryOptions.filter(opt => opt.category === 'drinking').map(opt => opt._id),
      smoking: discoveryOptions.filter(opt => opt.category === 'smoking').map(opt => opt._id),
    };

    // Clear existing users, subscriptions, and discovery settings
    // await User.deleteMany({});
    // await Subscription.deleteMany({});
    // await DiscoverySetting.deleteMany({});

    const users = [];
    const subscriptions = [];
    const discoverySettings = [];

    for (let i = 0; i < numUsers; i++) {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();
    //   const isEmailIdentifier = faker.datatype.boolean(); // Randomly choose email or phone
      const email =  faker.internet.email({ firstName, lastName }).toLowerCase();

      const userData = {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`,
        email ,
        // phoneNumber: !isEmailIdentifier ? identifier : null,
        password: await bcrypt.hash('Pa$$w0rd!', 12),
        role: customerRole._id,
        isActive: true,
        isVerified: true,
        authProvider: 'everbond',
        // deviceToken: faker.string.uuid(),
        // refreshToken: generateRefreshToken({ _id: new mongoose.Types.ObjectId() }), // Mock user ID
        gender: faker.helpers.arrayElement(genders)._id,
        maritalStatus: faker.helpers.arrayElement(maritalStatuses)._id,
        religion: faker.helpers.arrayElement(religions)._id,
        location: faker.location.city(),
        dob: faker.date.birthdate({ min: 18, max: 80, mode: 'age' }),
        pictures: [
          {
            url: faker.image.url(),
            publicId: faker.string.uuid(),
            type: 'image/jpeg',
          },
        ],
        profilePicture: {
          url: faker.image.url(),
          publicId: faker.string.uuid(),
          type: 'image/jpeg',
        },
        location: {
          type: 'Point',
          coordinates: [
            faker.location.longitude(),
            faker.location.latitude(),
          ],
        },
        pushNotificationsEnabled: faker.datatype.boolean(),
      };

      users.push(userData);

      // Create corresponding subscription
      const subscription = {
        userId: null, // Will be updated after user is inserted
        stripePlanId: freePlan._id,
        isActive: true,
        startDate: new Date(),
        expiresAt: null,
      };

      subscriptions.push(subscription);

      // Create corresponding discovery setting
      const discoverySetting = {
        userId: null, // Will be updated after user is inserted
        ageRange: faker.number.int({ min: 18, max: 80 }),
        interestedGender: faker.helpers.arrayElement(genders)._id,
        lookingFor: faker.helpers.arrayElements(optionsByCategory.lookingFor, faker.number.int({ min: 1, max: optionsByCategory.lookingFor.length })),
        openTo: faker.helpers.arrayElements(optionsByCategory.openTo, faker.number.int({ min: 1, max: optionsByCategory.openTo.length })),
        languages: faker.helpers.arrayElements(optionsByCategory.languages, faker.number.int({ min: 1, max: optionsByCategory.languages.length })),
        familyPlans: faker.helpers.arrayElements(optionsByCategory.familyPlans, faker.number.int({ min: 1, max: optionsByCategory.familyPlans.length })),
        loveStyle: faker.helpers.arrayElements(optionsByCategory.loveStyle, faker.number.int({ min: 1, max: optionsByCategory.loveStyle.length })),
        pets: faker.helpers.arrayElements(optionsByCategory.pets, faker.number.int({ min: 1, max: optionsByCategory.pets.length })),
        drinking: faker.helpers.arrayElements(optionsByCategory.drinking, faker.number.int({ min: 1, max: optionsByCategory.drinking.length })),
        smoking: faker.helpers.arrayElements(optionsByCategory.smoking, faker.number.int({ min: 1, max: optionsByCategory.smoking.length })),
        discoveryRadius: faker.number.int({ min: 5000, max: 100000 }), // 5km to 100km
      };

      discoverySettings.push(discoverySetting);
    }

    // Insert users
    const insertedUsers = await User.insertMany(users);

    // Update subscriptions and discovery settings with user IDs
    const subscriptionsWithUserIds = subscriptions.map((sub, index) => ({
      ...sub,
      userId: insertedUsers[index]._id,
    }));

    const discoverySettingsWithUserIds = discoverySettings.map((setting, index) => ({
      ...setting,
      userId: insertedUsers[index]._id,
    }));

    // Insert subscriptions
    const insertedSubscriptions = await Subscription.insertMany(subscriptionsWithUserIds);

    // Update users with subscription IDs
    for (let i = 0; i < insertedUsers.length; i++) {
      insertedUsers[i].subscriptionId = insertedSubscriptions[i]._id;
      await insertedUsers[i].save();
    }

    // Insert discovery settings
    await DiscoverySetting.insertMany(discoverySettingsWithUserIds);

    console.log(`${numUsers} users, subscriptions, and discovery settings seeded successfully`);

    // Disconnect from MongoDB
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error seeding users, subscriptions, and discovery settings:', error);
    process.exit(1);
  }
}

// Run the seeder
seedUsers(250);