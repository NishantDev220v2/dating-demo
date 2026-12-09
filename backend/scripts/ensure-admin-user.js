/**
 * Ensures default Admin role and admin login exist (non-destructive upsert).
 * Usage: node scripts/ensure-admin-user.js
 */
const dotenv = require("dotenv");
const connectDB = require("../src/config/db");
const User = require("../src/models/User");
const Role = require("../src/models/Role");
const Application = require("../src/models/Application");

dotenv.config();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "webdev@yopmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "secret123";

async function ensureRoles() {
  const roleNames = ["Admin", "Customer"];
  const roles = {};

  for (const name of roleNames) {
    let role = await Role.findOne({ name });
    if (!role) {
      role = await Role.create({ name });
      console.log(`Created role: ${name}`);
    }
    roles[name] = role;
  }

  return roles;
}

async function ensureAdminApplication(adminUserId) {
  let application = await Application.findOne({ user_id: adminUserId });

  if (application) {
    console.log(`Admin application already exists: ${application.name}`);
    return application;
  }

  application = await Application.create({
    name: "Everbond",
    primaryColor: "#FF5733",
    secondaryColor: "#C70039",
    fontStyle: "Roboto",
    tagLine: "Dating App",
    user_id: adminUserId,
  });

  console.log(`Created admin application: ${application.name}`);
  return application;
}

async function ensureAdminUser() {
  await connectDB();

  const roles = await ensureRoles();
  const adminRole = roles.Admin;

  let user = await User.findOne({ email: ADMIN_EMAIL });

  if (user) {
    user.password = ADMIN_PASSWORD;
    user.role = adminRole._id;
    user.isActive = true;
    user.emailVerified = true;
    user.isDeleted = false;
    await user.save();
    console.log(`Updated admin user: ${ADMIN_EMAIL}`);
  } else {
    user = await User.create({
      fullName: "Admin User",
      firstName: "Admin",
      lastName: "User",
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: adminRole._id,
      isActive: true,
      emailVerified: true,
    });
    console.log(`Created admin user: ${ADMIN_EMAIL}`);
  }

  await ensureAdminApplication(user._id);

  console.log(`Admin login ready — email: ${ADMIN_EMAIL}, password: ${ADMIN_PASSWORD}`);
  process.exit(0);
}

ensureAdminUser().catch((error) => {
  console.error("Failed to ensure admin user:", error.message);
  process.exit(1);
});
