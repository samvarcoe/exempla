import { setDriver } from '../../../../../src/process-driver.ts';
import { playwrightDriver } from '../../../../../src/playwright/driver.ts';

setDriver(playwrightDriver);
