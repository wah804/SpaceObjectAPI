const { Galaxy, Star, Planet } = require('../models');

async function seedDatabase() {
  try {
    const galaxyCount = await Galaxy.count();
    if (galaxyCount > 0) {
      console.log('Database already has data. Skipping seed.');
      return;
    }

    console.log('Seeding initial space objects...');

    // 1. Create Galaxies
    const milkyWay = await Galaxy.create({
      name: 'Milky Way',
      type: 'Spiral',
      distanceLightYears: 0
    });

    const andromeda = await Galaxy.create({
      name: 'Andromeda',
      type: 'Spiral',
      distanceLightYears: 2537000
    });

    const triangulum = await Galaxy.create({
      name: 'Triangulum',
      type: 'Spiral',
      distanceLightYears: 2730000
    });

    // 2. Create Stars
    const sol = await Star.create({
      name: 'Sol',
      spectralType: 'G2V',
      luminosity: 1.0,
      galaxyId: milkyWay.id
    });

    const sirius = await Star.create({
      name: 'Sirius A',
      spectralType: 'A1V',
      luminosity: 25.4,
      galaxyId: milkyWay.id
    });

    const proximaCentauri = await Star.create({
      name: 'Proxima Centauri',
      spectralType: 'M5.5Ve',
      luminosity: 0.0017,
      galaxyId: milkyWay.id
    });

    // 3. Create Planets
    const earth = await Planet.create({
      name: 'Earth',
      type: 'Terrestrial',
      mass: 1.0
    });

    const mars = await Planet.create({
      name: 'Mars',
      type: 'Terrestrial',
      mass: 0.107
    });

    const jupiter = await Planet.create({
      name: 'Jupiter',
      type: 'Gas Giant',
      mass: 317.8
    });

    const proximaB = await Planet.create({
      name: 'Proxima Centauri b',
      type: 'Terrestrial',
      mass: 1.17
    });

    // 4. Create Associations (StarPlanet)
    await sol.addPlanets([earth, mars, jupiter]);
    await proximaCentauri.addPlanet(proximaB);

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

module.exports = seedDatabase;
