import('./switch.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./app.js?v=0.1.139-77d32295').catch(e=>{console.error(e);if(window.LW_FAIL)window.LW_FAIL()});

import('./suggest.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./journeys.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./search.js'+new URL(import.meta.url).search).catch(e=>console.error(e));

import('./reading-kit.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./pageturn-kit.js'+new URL(import.meta.url).search).catch(e=>console.error(e));

import('./study-disclose.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
