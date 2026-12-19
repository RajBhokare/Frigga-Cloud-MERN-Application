require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const startServer = async () => {
  try {
    await connectDB();
    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`PulseWatch API listening on port ${port}`);
    });
  } catch (error) {
    console.error(`Unable to start PulseWatch API: ${error.message}`);
    process.exitCode = 1;
  }
};

startServer();
