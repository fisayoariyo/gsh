import {createStore} from '../store.mjs';
const store = createStore(process.env.MOTION_DB || './data/motion.sqlite');
const id = process.argv[2];
if (id && /^\d+$/.test(id)) console.log('Approved answers:',store.approve(Number(id)));
else console.table(store.pending());
store.close();
