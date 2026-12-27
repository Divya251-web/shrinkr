const { MongoClient } = require("mongodb");
const createApp = require("./app");

async function start() {
  // The database address holds a password, so it comes from an environment variable.
  if (!process.env.MONGODB_URI) throw new Error("Set the MONGODB_URI environment variable.");
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();

  const port = process.env.PORT || 3000;
  createApp(client.db("shrinkr").collection("links"))
    .listen(port, () => console.log("Shrinkr running on port " + port));
}

start().catch(error => {
  console.error(error.message);
  process.exit(1);
});
