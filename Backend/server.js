import app from "./src/app.js";
import connectDB from "./src/config/database.js";


const port = process.env.PORT || 3000;

connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    })
    .catch((error) => {
        console.error("Could not connect to the database:", error);
        process.exitCode = 1;
    });
