const ApiError = require("../utils/ApiError");
const { countDistance } = require("../utils/geolocation");
const httpStatusCode = require("../utils/httpStatusCode");
const prismaClient = require("../utils/prismaClient");

const getProvinces = () =>
  prismaClient.province.findMany({
    include: {
      cities: true,
    },
  });

const getProvince = (provinceId) => {
  return prismaClient.province.findUnique({
    where: {
      id: provinceId,
    },
    include: {
      cities: true,
    },
  });
};

const getCities = async (provinceId) => {
  return prismaClient.city.findMany({
    where: {
      provinceId,
    },
  });
};

const getCity = async (provinceId, cityId) => {
  const province = await getProvince(provinceId);

  if (!province) {
    throw new ApiError(httpStatusCode.NOT_FOUND, "Province not found");
  }

  return prismaClient.city.findUnique({
    where: {
      id: cityId,
    },
  });
};

const findNearestLocation = async (latitude, longitude) => {
  const provinces = await prismaClient.province.findMany({
    include: {
      cities: true,
    },
  });

  const locations = [];

  for (const province of provinces) {
    for (const city of province.cities) {
      const distance = countDistance(
        latitude,
        longitude,
        city.coordinate.latitude,
        city.coordinate.longitude
      );
      locations.push({
        distance,
        province: { id: province.id, slug: province.slug },
        city: { id: city.id, slug: city.slug },
      });
    }
  }

  const { distance, ...nearestLocation } = locations.sort(
    (a, b) => a.distance - b.distance
  )[0];

  return nearestLocation;
};

// Function to find nearest cities
const findNearestCities = async (latitude, longitude, maxDistance = 100000) => { // distance in meters
  try {
    const result = await prismaClient.city.aggregateRaw({
      pipeline: [
        {
          $geoNear: {
            "near" : {
              "type" : "Point",
              "coordinates" : [
                112.7419,
                -7.2484
              ]
            },
            "distanceField" : "distance",
            "maxDistance" : maxDistance,
            "spherical" : true
          }
        },
        {
          $limit: 5 // Limit to 5 nearest cities
        }
      ]
    });

    // Transform the result array
    const formattedResult = result.map((item) => {
      const { _id, provinceId, ...cityWithoutId } = item; // Destructure to remove _id
      return {
        // Extract the string value from the $oid object
        city: {
          id: _id.$oid,
          ...cityWithoutId,
        },
        province: {
          id: provinceId.$oid,
        },
      };
    });

    // Return the result array (format may vary depending on MongoDB version)
    return formattedResult[0] || [];
  } catch (error) {
    console.error("Error finding nearest cities:", error);
    throw error;
  }
};

module.exports = {
  getProvinces,
  getCity,
  getProvince,
  findNearestLocation,
  getCities,
  findNearestCities,
};
