const express = require("express");
const router = express.Router();

// Uses a free, no-key dataset shipped via npm
// https://www.npmjs.com/package/country-state-city
const { Country, State, City } = require("country-state-city");

// GET /places/countries
router.get("/countries", (req, res) => {
  const countries = Country.getAllCountries().map((c) => ({
    name: c.name,
    isoCode: c.isoCode,
    phonecode: c.phonecode,
    currency: c.currency,
    latitude: c.latitude,
    longitude: c.longitude,
    flag: c.flag,
  }));
  res.json(countries);
});

// GET /places/countries/:countryCode/states
router.get("/countries/:countryCode/states", (req, res) => {
  const { countryCode } = req.params;
  const states = State.getStatesOfCountry(countryCode.toUpperCase()).map(
    (s) => ({
      name: s.name,
      isoCode: s.isoCode,
      countryCode: s.countryCode,
      latitude: s.latitude,
      longitude: s.longitude,
    }),
  );
  res.json(states);
});

// GET /places/countries/:countryCode/cities
router.get("/countries/:countryCode/cities", (req, res) => {
  const { countryCode } = req.params;
  const cities = City.getCitiesOfCountry(countryCode.toUpperCase()).map(
    (c) => ({
      name: c.name,
      countryCode: c.countryCode,
      stateCode: c.stateCode,
      latitude: c.latitude,
      longitude: c.longitude,
    }),
  );
  res.json(cities);
});

// GET /places/states/:stateCode/cities?country=US
router.get("/states/:stateCode/cities", (req, res) => {
  const { stateCode } = req.params;
  const countryCode = (req.query.country || "").toUpperCase();
  if (!countryCode) {
    return res
      .status(400)
      .json({ error: "Query param 'country' is required (ISO code)." });
  }
  const cities = City.getCitiesOfState(
    countryCode,
    stateCode.toUpperCase(),
  ).map((c) => ({
    name: c.name,
    countryCode: c.countryCode,
    stateCode: c.stateCode,
    latitude: c.latitude,
    longitude: c.longitude,
  }));
  res.json(cities);
});

// GET /places/search/cities?q=lon&country=GB&state=ENG&limit=10
router.get("/search/cities", (req, res) => {
  const q = (req.query.q || "").trim().toLowerCase();
  const country = (req.query.country || "").toUpperCase();
  const state = (req.query.state || "").toUpperCase();
  const limit = Math.min(parseInt(req.query.limit || "15", 10), 50);

  let pool = [];
  if (country && state) {
    pool = City.getCitiesOfState(country, state);
  } else if (country) {
    pool = City.getCitiesOfCountry(country);
  } else {
    // Avoid returning the full world list unless searching
    pool = q ? City.getAllCities() : [];
  }

  const filtered = (
    q ? pool.filter((c) => c.name.toLowerCase().includes(q)) : pool
  )
    .slice(0, limit)
    .map((c) => ({
      name: c.name,
      countryCode: c.countryCode,
      stateCode: c.stateCode,
      latitude: c.latitude,
      longitude: c.longitude,
    }));

  res.json(filtered);
});

module.exports = router;
