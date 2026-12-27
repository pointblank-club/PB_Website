// Sets orgLogin of older GitLab records to the top-level group, taken from repoFullName.
// Dry run by default. Usage: MONGODB_URI=... node scripts/backfill-gitlab-orglogin.mjs [--apply] [--allow-remote]
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
const apply = process.argv.includes("--apply");

if (!uri) throw new Error("MONGODB_URI is not set");
const isLocal = /^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1)(:\d+)?(\/|\?|$)/.test(uri);
if (apply && !isLocal && !process.argv.includes("--allow-remote")) {
  throw new Error("Refusing to write to a non-local database without --allow-remote");
}

await mongoose.connect(uri);
try {
  const { db } = mongoose.connection;
  const contributions = db.collection("contributions_v2");
  const updates = [];
  const groups = new Set();

  for await (const doc of contributions.find({ platform: "gitlab" }, { projection: { orgLogin: 1, repoFullName: 1 } })) {
    const topGroup = doc.repoFullName?.split("/")[0].trim().toLowerCase();
    if (!topGroup || doc.orgLogin === topGroup) continue;
    console.log(`${doc.repoFullName}: ${doc.orgLogin} -> ${topGroup}`);
    updates.push({ updateOne: { filter: { _id: doc._id }, update: { $set: { orgLogin: topGroup } } } });
    groups.add(topGroup);
  }
  console.log(`${updates.length} record(s) to update`);

  if (apply && updates.length) {
    // Create the top-level org entry only if it is missing; existing ones are left untouched.
    await db.collection("orgs_v2").bulkWrite([...groups].map((login) => ({
      updateOne: {
        filter: { login, platform: "gitlab" },
        update: { $setOnInsert: { avatarUrl: "", htmlUrl: `https://gitlab.com/${login}`, lastFetched: new Date() } },
        upsert: true,
      },
    })));
    const result = await contributions.bulkWrite(updates);
    console.log(`${result.modifiedCount} record(s) updated`);
  } else if (updates.length) {
    console.log("Dry run: nothing written. Re-run with --apply to write.");
  }
} finally {
  await mongoose.disconnect();
}
