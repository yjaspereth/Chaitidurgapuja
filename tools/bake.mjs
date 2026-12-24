/* Sculpts the tractor driver from smooth distance fields and writes public/driver.bin.
   Run: node tools/bake.mjs */
import { sculpt } from './sdf.mjs';
import { driver } from './driver.mjs';
await sculpt(driver, import.meta.url, '../public/driver.bin');
