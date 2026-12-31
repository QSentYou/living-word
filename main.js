import('./app.js?v=0.1.128-cd22c65f').catch(e=>{console.error(e);if(window.LW_FAIL)window.LW_FAIL()});

import('./suggest.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./journeys.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./search.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
