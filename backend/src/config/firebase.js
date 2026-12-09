// Public demo: an in-memory stand-in, so the demo never needs (or touches) a real Firebase project.
if (process.env.DEMO_MODE === "true") {
  module.exports = require("../demo/rtdb");
  return;
}
const admin = require('firebase-admin');
require('dotenv').config(); 

const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(firebaseConfig),
    databaseURL: process.env.FIREBASE_DATABASE_URL
  });
}

const database = admin.database();
const messaging = admin.messaging();
const auth = admin.auth();

module.exports = {
  admin,
  auth,
  database,
  messaging,
};
