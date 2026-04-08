const mongoose = require("mongoose");

function connectToDB() {
    console.log("Attempting to connect to MongoDB...");
    console.log("MONGO_URI:", process.env.MONGO_URI ? "Set (length: " + process.env.MONGO_URI.length + ")" : "Not set");

    // Add connection event listeners
    mongoose.connection.on('connected', () => {
        console.log('✅ Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
        console.error('❌ Mongoose connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
        console.log('Mongoose disconnected');
    });

    mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
        socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    })
        .then(() => {
            console.log("✅ Server successfully connected to MongoDB")
        })
        .catch(err => {
            console.error(" Error connecting to MongoDB:", err.message);
            console.error("Full error:", err);
            process.exit(1);
        })
}

module.exports = connectToDB; 