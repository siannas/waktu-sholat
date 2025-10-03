const { PrismaClient } = require("@prisma/client");

// Create a separate instance to access the MongoDB client directly
const createGeospatialIndex = async () => {
  const prisma = new PrismaClient();
  
  try {
    // Use $runCommandRaw to create the geospatial index on the location field
    const result = await prisma.$runCommandRaw({
      createIndexes: "City",
      indexes: [
        {
          key: { "location": "2dsphere" },
          name: "location_2dsphere"
        }
      ]
    });
    
    console.log("Geospatial index created successfully:", result);
  } catch (error) {
    if (error.message && error.message.includes("already exists")) {
      console.log("Geospatial index already exists");
    } else {
      console.error("Error creating geospatial index:", error);
      throw error;
    }
  } finally {
    await prisma.$disconnect();
  }
};

module.exports = { 
  createGeospatialIndex
};