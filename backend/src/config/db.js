const dotenv = require("dotenv");
dotenv.config();

const dbURL = process.env.DB_URL;
const mongoose = require("mongoose");

const connectDB = async () => {
  await mongoose
    .connect(dbURL)
    .then(() => {
      console.log("MongoDB Connected");
    })
    .catch((error) => {
      console.log(error);
    });
};

module.exports = connectDB;
