const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Galaxy = sequelize.define('Galaxy', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  distanceLightYears: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  extension: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  tableName: 'galaxies',
  timestamps: true
});

module.exports = Galaxy;
