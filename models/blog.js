const { DataTypes, Model } = require('sequelize')
const { sequelize } = require('../util/db')

class Blog extends Model {}

Blog.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    author: {
      type: DataTypes.TEXT,
    },
    url: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    title: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    likes: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    year: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        validYear(value) {
          if (
            value !== null &&
            value !== undefined &&
            (!Number.isInteger(value) ||
              value < 1991 ||
              value > new Date().getFullYear())
          ) {
            throw new Error(
              `year must be an integer between 1991 and ${new Date().getFullYear()}`
            )
          }
        },
      },
    },
  },
  {
    sequelize,
    underscored: true,
    timestamps: true,
    modelName: 'blog',
    tableName: 'blogs',
  }
)

module.exports = Blog
