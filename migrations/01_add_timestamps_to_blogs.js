const { DataTypes, literal } = require('sequelize')

const up = async ({ context: queryInterface }) => {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.addColumn(
      'blogs',
      'created_at',
      {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('CURRENT_TIMESTAMP'),
      },
      { transaction }
    )
    await queryInterface.addColumn(
      'blogs',
      'updated_at',
      {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('CURRENT_TIMESTAMP'),
      },
      { transaction }
    )
  })
}

const down = async ({ context: queryInterface }) => {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.removeColumn('blogs', 'updated_at', { transaction })
    await queryInterface.removeColumn('blogs', 'created_at', { transaction })
  })
}

module.exports = { up, down }
