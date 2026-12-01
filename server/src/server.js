require('dotenv').config();
const cors = require('cors');
const app = require('./app');
const connectDB = require('./config/db');
const { startRecurringJob } = require('./jobs/recurringJob');

const dns = require('node:dns');

dns.setServers(['8.8.8.8', '8.8.4.4']);
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: 'https://smart-expense-tracker-7xny.onrender.com/api/',
  credentials: true
}));

const start = async () => {
  try {
    console.log('server enter')
    await connectDB();
    startRecurringJob();

    app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();
