// SPDX-License-Identifier: Apache-2.0
// The host has already scoped Web Storage and IndexedDB to this workspace.
// IFC editing uses Files. Optional handoff, offline and point-cloud stores must
// not exchange project data through origin-wide browser services.
Object.defineProperties(window, {
  BroadcastChannel:{value:undefined}, caches:{value:undefined},
});
Object.defineProperties(navigator, {
  storage:{value:undefined}, serviceWorker:{value:undefined},
});
Object.defineProperty(document, 'cookie', {get:() => '', set:() => {}});
