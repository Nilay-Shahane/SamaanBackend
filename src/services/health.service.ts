import mongoose from "mongoose";

async function pingDatabase() {
  try {
    const database = mongoose.connection.db;

    if (!database) return false;

    await database.admin().ping();
    return true;
  } catch (err) {
    console.log("Error while pinging database" + err);
    return false;
  }
}

export default pingDatabase;
