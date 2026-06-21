const sequelize = require('../config/database');
const Galaxy = require('./Galaxy');
const Star = require('./Star');
const Planet = require('./Planet');

// One-to-Many: Galaxy -> Star
Galaxy.hasMany(Star, {
  foreignKey: 'galaxyId',
  as: 'stars',
  onDelete: 'CASCADE'
});
Star.belongsTo(Galaxy, {
  foreignKey: 'galaxyId',
  as: 'galaxy'
});

// Many-to-Many: Star <-> Planet
Star.belongsToMany(Planet, {
  through: 'StarPlanet',
  as: 'planets',
  foreignKey: 'starId',
  otherKey: 'planetId',
  onDelete: 'CASCADE'
});
Planet.belongsToMany(Star, {
  through: 'StarPlanet',
  as: 'stars',
  foreignKey: 'planetId',
  otherKey: 'starId',
  onDelete: 'CASCADE'
});

module.exports = {
  sequelize,
  Galaxy,
  Star,
  Planet
};
