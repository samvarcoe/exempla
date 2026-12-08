import { setDriver } from '../../../../../src/process-driver.ts';
import { wdioDriver } from '../../../../../src/wdio/driver.ts';

setDriver(wdioDriver);
