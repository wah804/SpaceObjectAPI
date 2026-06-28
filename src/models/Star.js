const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Star = sequelize.define('Star', {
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
  spectralType: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  luminosity: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  galaxyId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'galaxies',
      key: 'id'
    }
  },
  extension: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  tableName: 'stars',
  timestamps: true
});

module.exports = Star;
