import('./app.js?v=0.1.111-20e98e0a').catch(e=>{console.error(e);if(window.LW_FAIL)window.LW_FAIL()});

import('./suggest.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
import('./journeys.js'+new URL(import.meta.url).search).catch(e=>console.error(e));
