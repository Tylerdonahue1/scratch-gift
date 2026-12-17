const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.log("No DATABASE_URL. The in-app mock compositor is the render path. Exiting.");
  process.exit(0);
}

console.log("Composite worker is present. Live compositing stays off in this build.");
process.exit(0);
