const OrganizationSettings = require("../models/OrganizationSettings");

async function getOrganizationSettings() {
  return OrganizationSettings.findOneAndUpdate(
    { key: "organization" },
    { $setOnInsert: { key: "organization" } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

module.exports = { getOrganizationSettings };
