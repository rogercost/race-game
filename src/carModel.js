import { CAR_BY_ID, DEFAULT_CAR_ID, normalizeLook } from './garage.js';
import { buildOriginal } from './cars/original.js';
import { buildWedge } from './cars/wedge.js';
import { buildSupercar } from './cars/supercar.js';
import { buildHyper } from './cars/hyper.js';

const BUILDERS = {
  original: buildOriginal,
  wedge: buildWedge,
  supercar: buildSupercar,
  hyper: buildHyper,
};

/**
 * Build one of the garage cars. Returns the shared car contract used by Game:
 * { root, chassis, body, wheels, steeringWheels, meshCount, applyLook }.
 */
export function createCarModel(carId, { look = null, ghost = false } = {}) {
  const id = CAR_BY_ID[carId] ? carId : DEFAULT_CAR_ID;
  const normalizedLook = normalizeLook(id, look);
  const builder = BUILDERS[id] || buildOriginal;
  const car = builder({ look: normalizedLook, ghost });
  car.carId = id;
  car.look = { ...normalizedLook };
  return car;
}

/** Backwards-compatible alias for the original wedge coupe. */
export function createRoadster({ ghost = false, look = null } = {}) {
  return createCarModel('original', { ghost, look });
}
