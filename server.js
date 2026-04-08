require("dotenv").config();

const app = require("./Src/app");
const connectToDB = require("./Src/config/db");

connectToDB();   

app.listen(3000, () => {
    console.log("server is running on port 3000");
});
