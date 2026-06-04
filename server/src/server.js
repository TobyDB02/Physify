const express = require("express");
const cors = require("cors");
require("dotenv").config();

const spotifyAuthRoutes = require("./routes/spotifyAuthRoutes");
const albumRoutes = require("./routes/albumRoutes");
const artistRoutes = require("./routes/artistRoutes");
const searchRoutes = require("./routes/searchRoutes");
const localDataRoutes = require("./routes/localDataRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));

app.get("/", (req, res) => {
    res.send("Physify API is running");
});

app.use("/api/spotify", spotifyAuthRoutes);
app.use("/api/albums", albumRoutes);
app.use("/api/artists", artistRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/local-data", localDataRoutes);

const PORT = process.env.PORT || 5050;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});