const app = require('./app');
const { sequelize } = require('./models');
const seedDatabase = require('./config/seed');

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Sync models to SQLite database
    // { alter: true } will dynamically add columns if they don't exist
    await sequelize.sync({ alter: true });
    console.log('Database synchronized.');

    // Seed database with default data
    await seedDatabase();

    // Start server
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Unable to connect to the database or start server:', error);
  }
}

startServer();
