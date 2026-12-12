require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureAdminExists } = require('./utils/adminBootstrap');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (process.env.MONGO_URI) {
    await connectDB();
    await ensureAdminExists();
  } else {
    console.warn('MONGO_URI not set — starting server without database connection.');
  }

  app.listen(PORT, () => {
    console.log(`Eventora backend running on port ${PORT}`);
  });
};

startServer();
