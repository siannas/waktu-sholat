/**
 * Test script to verify geospatial functionality
 */
const { findNearestCities } = require("../src/services/province.service");

async function testGeospatial() {
  console.log("Testing geospatial functionality...");
  
  try {
    // Test coordinates for Jakarta (as an example)
    const longitude = 112.7419; // Jakarta longitude
    const latitude = -7.2484;   // Jakarta latitude

    console.log(`Searching for cities near coordinates: [${longitude}, ${latitude}]`);
    const nearestCities = await findNearestCities(longitude, latitude, 50000); // 50km radius
    
    console.log("Nearest cities found:");
    console.log(nearestCities._id);
    console.log(JSON.stringify(nearestCities, null, 2));
    
  } catch (error) {
    console.error("Error testing geospatial functionality:", error);
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  testGeospatial();
}

module.exports = { testGeospatial };