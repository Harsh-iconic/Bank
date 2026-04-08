require('dotenv').config();
const mongoose = require('mongoose');
const userModel = require('./Src/models/user.model');

async function updateUser() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        const result = await userModel.updateOne(
            { email: 'ramu@gmail.com' },
            { $set: { systemUser: true } }
        );

        console.log('Update result:', result);

        const user = await userModel.findOne({ email: 'ramu@gmail.com' }).select('+systemUser');
        console.log('User after update:', user);

        if (user.systemUser) {
            console.log('✅ SUCCESS: ramu@gmail.com is now a system user!');
        } else {
            console.log('❌ ERROR: systemUser is still false');
        }

        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

updateUser();
