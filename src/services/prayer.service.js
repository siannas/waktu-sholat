const { find: findTimeZone } = require("geo-tz");
const { isValidLongitude, isValidLatitude } = require("../utils/utility");
const ApiError = require("../utils/ApiError");
const httpStatusCode = require("../utils/httpStatusCode");
const locationService = require("./province.service");
const prismaClient = require("../utils/prismaClient");

/**
 * Retrieves prayer times for a specific location.
 * 
 * @param {number} provinceId - The ID of the province
 * @param {number} cityId - The ID of the city
 * @param {string|null|undefined} filterDate - Optional date filter with the following behavior:
 *   - If null or undefined: returns prayers for the current month
 *   - If 'now': returns prayers for the current date only
 *   - If in 'YYYY-MM-DD' format: returns prayers for the specified date only
 * 
 * @returns {Object} Object containing city information and filtered prayers
 * @throws {ApiError} If the city is not found
 */
const getPrayerByLocation = async (provinceId, cityId, filterDate) => {
  const city = await locationService.getCity(provinceId, cityId);

  if (!city) {
    throw new ApiError(httpStatusCode.NOT_FOUND, "City not found");
  }

  const [clientTextTimeZone] = findTimeZone(
    city.coordinate.latitude,
    city.coordinate.longitude
  );

  const clientDate = new Date().toLocaleString("en", {
    timeZone: clientTextTimeZone,
  });

  const [month, date, year] = clientDate.split(",")[0].split("/");
  const dateFilter = () => {
    if (!filterDate) {
      return { startsWith: `${year}-${month}` };
    }

    if (filterDate === 'now') {
      return { equals: `${year}-${month}-${date}` };
    }

    // To ensure the correct YYYY-MM-DD format, the string can be returned directly
    // if you trust the input, or you can reformat it if necessary.
    return { equals: filterDate.split("-").map((part) => parseInt(part)).join("-") };
  };

  const times = await prismaClient.city.findUnique({
    where: {
      id: cityId,
    },
    include: {
      province: true,
      prayers: {
        where: {
          date: dateFilter(),
        },
      },
    },
  });

  const sortedDate = times.prayers.sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  return { ...times, prayers: sortedDate };
};

/**
 * Retrieves prayer times for a given latitude and longitude.
 * 
 * @param {string|number} latitude - Latitude coordinate (default: "-6.170088888888889")
 * @param {string|number} longitude - Longitude coordinate (default: "106.83105")
 * @param {string|null|undefined} date - Optional date filter with the following behavior:
 *   - If null or undefined: returns prayers for the current month
 *   - If 'now': returns prayers for the current date only
 *   - If in 'YYYY-MM-DD' format: returns prayers for the specified date only
 * 
 * @returns {Object} Object containing prayer information for the nearest city
 * @throws {ApiError} If latitude/longitude are invalid or if the nearest city is not found
 */
const getPrayer = async ({
  latitude = "-6.170088888888889",
  longitude = "106.83105",
  date,
}) => {
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
    throw new ApiError(
      httpStatusCode.BAD_REQUEST,
      "Latitude must be >= -90 and <= 90 and longitude must be >= -180 and <= 180"
    );
  }

  // const nearestLocation = await locationService.findNearestLocation(
  //   latitude,
  //   longitude
  // );
  const nearestLocation = await locationService.findNearestCities(
    latitude,
    longitude
  );

  return getPrayerByLocation(
    nearestLocation.province.id,
    nearestLocation.city.id,
    date
  );
};

module.exports = { getPrayer };
