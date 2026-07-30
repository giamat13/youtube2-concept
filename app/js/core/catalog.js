/**
 * Synchronous lookups that render paths need.
 *
 * Categories and filters are small, immutable and needed inside tight render
 * loops (every video card draws a category badge), so they are fetched once at
 * boot through the service layer and cached here. Everything else stays async.
 */

import { api } from '../services/index.js';

let categories = [];
let filters = [];
let backgrounds = [];
const byId = new Map();

export async function loadCatalog() {
  const [cats, fils, bgs] = await Promise.all([
    api.categories.list(),
    api.prefs.filters(),
    api.prefs.backgrounds(),
  ]);
  categories = cats.items;
  filters = fils.items;
  backgrounds = bgs.items;
  byId.clear();
  categories.forEach((c) => byId.set(c.id, c));
}

export const getCategory = (id) => byId.get(id) || null;
export const allCategories = () => categories;
export const allFilters = () => filters;
export const allBackgrounds = () => backgrounds;
export const getFilter = (id) => filters.find((f) => f.id === id) || filters[0] || null;
export const getBackground = (id) => backgrounds.find((b) => b.id === id) || backgrounds[0] || null;
