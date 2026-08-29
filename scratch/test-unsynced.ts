import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import { challengeService } from "../src/server/services/challenge.service";

async function testUnsyncedUser() {
  await connectToDatabase();

  const brandNewAuthId = "brand_new_supabase_user_without_db_record";

  console.log("\n--- Testing getChallenges for brand new unsynced user ---");
  const res = await challengeService.getChallenges(
    brandNewAuthId,
    undefined,
    "community"
  );
  console.log(`Returned ${res.length} challenges for unsynced user!`);

  await mongoose.disconnect();
}

testUnsyncedUser().catch(console.error);
