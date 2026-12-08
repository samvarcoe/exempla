import { setDriver } from '../../../../../src/process-driver.ts';
import { vitestDriver } from '../../../../../src/vitest/driver.ts';

setDriver(vitestDriver);
