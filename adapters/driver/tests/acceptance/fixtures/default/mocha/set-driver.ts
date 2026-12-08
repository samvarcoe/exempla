import { setDriver } from '../../../../../src/process-driver.ts';
import { mochaDriver } from '../../../../../src/mocha/driver.ts';

setDriver(mochaDriver);
